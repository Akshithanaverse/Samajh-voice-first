import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler from '../api/ai.js'
import { loadFollowups, loadResults } from '../src/flow/useLiveService.js'
import { flowReducer, initialFlow } from '../src/flow/stateMachine.js'
import { spokenLanguage } from '../src/flow/voiceLanguage.js'
import { correctionValue, extractFacts, yesOrNo } from '../src/utils/extractFacts.js'
import { offlineResults } from '../src/utils/offlineResults.js'

const story = 'Mera flat deposit 18,000 rupaye landlord ne nahi diya. I moved out on 5 July.'

test('a rejected amount stays out of the offline complaint', () => {
  const answers = [{ question: 'Who is this about?', answer: 'Ravi' }]
  const facts = extractFacts(story, answers)
  assert.deepEqual(facts.map(({ value }) => value), ['18,000 rupaye', '5 July', 'Ravi'])
  let flow = { ...initialFlow, stage: 'confirm', facts }
  flow = flowReducer(flow, { type: 'correct' })
  assert.deepEqual(flow.confirmedFacts, [])
  flow = flowReducer(flow, { type: 'corrected', value: correctionValue('amount', '19,000 rupees') })
  assert.equal(flow.stage, 'confirm')
  flow = flowReducer(flow, { type: 'confirm', accept: true })
  const result = offlineResults('tenancy', 'en', flow.confirmedFacts)
  assert.match(result.complaint.body, /19,000 rupees/)
  assert.doesNotMatch(result.complaint.body, /18,000/)
})

test('handles common mixed-language confirmations and switch commands', () => {
  assert.equal(yesOrNo('हाँ, सही'), true)
  assert.equal(yesOrNo('avunu'), true)
  assert.equal(yesOrNo('nahi'), false)
  assert.equal(yesOrNo('kaadu'), false)
  assert.equal(spokenLanguage('Speak in Hindi.'), 'hi')
  assert.equal(spokenLanguage('తెలుగులో మాట్లాడండి'), 'te')
  assert.equal(spokenLanguage('I could not speak in English at the hospital'), null)
  assert.equal(correctionValue('amount', 'ఇరవై ఐదు వేల రూపాయలు'), 'ఇరవై ఐదు వేల రూపాయలు')
})

const followups = {
  category: 'tenancy', summary: 'A deposit was withheld.', questions: ['Who was your landlord?'], safetyFlag: false,
}

function geminiResponse(text) {
  return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
}

async function invoke(body, method = 'POST') {
  const response = {
    setHeader() {},
    end(encoded) { this.data = JSON.parse(encoded) },
  }
  await handler({ method, headers: { 'content-type': 'application/json' }, body }, response)
  return [response.statusCode, response.data]
}

test('retries malformed or temporarily unavailable Gemini responses once', async (t) => {
  const payload = { mode: 'followups', language: 'en', story }
  const key = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'local-test'
  t.after(() => {
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
  })
  let calls = 0
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, options) => {
    const body = JSON.parse(options.body)
    assert.equal(body.generationConfig.responseMimeType, 'application/json')
    calls += 1
    return geminiResponse(calls === 2 ? JSON.stringify(followups) : 'not JSON')
  })
  assert.deepEqual(await invoke(payload), [200, followups])
  assert.equal(calls, 2)
  calls = 2
  assert.deepEqual(await invoke(payload), [502, { error: 'invalid_model_output' }])
  assert.equal(calls, 4)
  fetch.mock.mockImplementation(async () => new Response(null, { status: 429 }))
  assert.deepEqual(await invoke(payload), [429, { error: 'model_unavailable' }])
  assert.equal(fetch.mock.callCount(), 5)
  fetch.mock.mockImplementation(async () => { throw new DOMException('Timed out', 'TimeoutError') })
  assert.deepEqual(await invoke(payload), [504, { error: 'model_timeout' }])
  assert.equal(fetch.mock.callCount(), 7)
  let temporaryAttempts = 0
  fetch.mock.mockImplementation(async () => {
    temporaryAttempts += 1
    return temporaryAttempts === 1 ? new Response(null, { status: 503 }) : geminiResponse(JSON.stringify(followups))
  })
  assert.deepEqual(await invoke(payload), [200, followups])
  assert.equal(temporaryAttempts, 2)
})

test('keeps the current case and makes no more requests in Demo Mode after a 429', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }))
  const signal = new AbortController().signal
  const result = await loadFollowups('en', story, 'live', signal)
  assert.equal(result.fallback, true)
  assert.equal(result.failure, 'HTTP 429')
  assert.equal(result.category, 'tenancy')
  assert.equal(result.facts[0].value, '18,000 rupaye')
  assert.equal(result.questions.length, 3)
  await loadFollowups('en', story, 'demo', signal)
  assert.equal(fetch.mock.callCount(), 1)
})

test('a live retry keeps the story and omits skipped offline answers from the API request', async (t) => {
  const flow = flowReducer({ ...initialFlow, stage: 'results', story, category: 'tenancy', answers: [
    { question: 'Who was your landlord?', answer: '' },
    { question: 'Do you have proof?', answer: 'A receipt.' },
  ] }, { type: 'fallback', failure: 'NETWORK' })
  const retry = flowReducer(flow, { type: 'retryLive' })
  assert.equal(retry.stage, 'generating')
  assert.equal(retry.mode, 'live')
  assert.equal(retry.fallback, false)
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(offlineResults('tenancy', 'hi', [])))
  const response = await loadResults('hi', retry, new AbortController().signal)
  assert.equal(response.category, 'tenancy')
  const sent = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.equal(sent.story, story)
  assert.deepEqual(sent.answers, [{ question: 'Do you have proof?', answer: 'A receipt.' }])
})

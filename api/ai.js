import { setTimeout as delay } from 'node:timers/promises'
import { categories, factKinds, isText, validAiResponse } from '../src/flow/aiContract.js'
import { classify, offlineResults } from '../src/utils/offlineResults.js'
import { redactCaseDetails, containsFinancialDetail } from '../src/utils/extractFacts.js'
import { hasDanger } from '../src/flow/safety.js'
import { schemas, systemPrompt } from './prompt.js'

const DEFAULT_MODEL = 'gemini-3.1-flash-lite'
const MAX_BODY_BYTES = 32768
const locales = { en: 'English (en-IN)', hi: 'Hindi (hi-IN)', te: 'Telugu (te-IN)' }
const temporaryStatuses = new Set([408, 500, 502, 503, 504])

export const config = { maxDuration: 30 }

class RequestError extends Error {
  constructor(status, code, retryable = false) {
    super(code)
    this.status = status
    this.retryable = retryable
  }
}

function respond(response, status, data) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(data))
}

async function readBody(request) {
  try {
    if (request.body !== undefined) {
      return typeof request.body === 'string' ? JSON.parse(request.body) : request.body
    }
    let bytes = 0
    const chunks = []
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      const buffer = Buffer.from(chunk)
      bytes += buffer.length
      if (bytes > MAX_BODY_BYTES) throw new RequestError(413, 'body_too_large')
      chunks.push(buffer)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch (error) {
    if (error instanceof RequestError) throw error
    throw new RequestError(400, 'invalid_json')
  }
}

function validateInput(input) {
  if (!input || typeof input.mode !== 'string' || !Object.hasOwn(schemas, input.mode) ||
      typeof input.language !== 'string' || !Object.hasOwn(locales, input.language) || !isText(input.story, 6000)) {
    throw new RequestError(400, 'invalid_input')
  }
  const { mode, language, story } = input
  if (mode === 'followups') return { mode, language, story }
  const { answers, confirmedFacts } = input
  const validAnswers = Array.isArray(answers) && answers.length <= 3 &&
    answers.every((item) => isText(item?.question, 160) && isText(item?.answer, 2400))
  const validFacts = Array.isArray(confirmedFacts) && confirmedFacts.length <= 3 &&
    confirmedFacts.every((fact) => factKinds.includes(fact?.kind) && isText(fact.value, 140)) &&
    new Set(confirmedFacts.map((fact) => fact.kind)).size === confirmedFacts.length
  if (!validAnswers || !validFacts) throw new RequestError(400, 'invalid_input')
  return { mode, language, story, answers, confirmedFacts, category: categories.includes(input.category) ? input.category : undefined }
}

function safeComplaint(complaint) {
  const body = complaint.body
  return ['[Your name]', '[Your address]', '[Date]'].every((token) => body.includes(token)) &&
    !containsFinancialDetail(`${complaint.title} ${body}`) && !/\[detail\]/iu.test(body)
}

function attachFacts(complaint, facts) {
  const details = facts.length
    ? facts.map(({ kind, value }) => `${{ party: 'Person or organisation', date: 'When it happened', amount: 'Amount in dispute' }[kind]}: ${value}`).join('\n')
    : 'Date, amount and other party: [Add if known]'
  return {
    title: complaint.title,
    body: `${complaint.body.replace(/\n\s*(?:yours (?:faithfully|sincerely)|sincerely|respectfully)[\s\S]*$/iu, '').trim()}\n\n${details}\n\nYours faithfully,\n[Your name]`,
  }
}

async function generateGemini(key, model, mode, request, timeout) {
  const signal = AbortSignal.timeout(timeout)
  let response
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal,
      body: JSON.stringify(request),
    })
  } catch (error) {
    if (signal.aborted || error?.name === 'TimeoutError') throw new RequestError(504, 'model_timeout', true)
    throw new RequestError(502, 'model_unavailable', true)
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    if (response.status === 429) throw new RequestError(429, 'model_unavailable')
    throw new RequestError(502, 'model_unavailable', temporaryStatuses.has(response.status))
  }
  try {
    const envelope = await response.json()
    const parts = envelope.candidates?.[0]?.content?.parts ?? []
    const result = JSON.parse(parts.filter((part) => !part.thought).map(({ text }) => text ?? '').join(''))
    if (validAiResponse(mode, result) && (mode === 'followups' || safeComplaint(result.complaint))) return result
  } catch {
    if (signal.aborted) throw new RequestError(504, 'model_timeout', true)
  }
  throw new RequestError(502, 'invalid_model_output', true)
}

async function askGemini(key, model, input, groundedCategory, guidance) {
  const { mode, story, answers, confirmedFacts, language } = input
  const report = mode === 'results' ? redactCaseDetails(story, answers, confirmedFacts) : { story }
  const request = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    generationConfig: {
      responseMimeType: 'application/json', responseJsonSchema: schemas[mode], maxOutputTokens: 2200,
      ...(model === DEFAULT_MODEL ? { thinkingConfig: { thinkingLevel: 'MINIMAL' } } : {}),
    },
  }
  const payload = { mode, language: locales[language], categoryHint: groundedCategory, guidance, report }
  const generate = (contents, timeout) => generateGemini(key, model, mode, {
    ...request, contents: [{ role: 'user', parts: [{ text: JSON.stringify(contents) }] }],
  }, timeout)

  try {
    return await generate(payload, 12_000)
  } catch (error) {
    if (!error.retryable) throw error
    await delay(300)
    return generate({
      ...payload,
      retry: 'Return complete valid JSON. For a complaint, use all three bracketed placeholders and omit identifying details and all numbers.',
    }, 11_000)
  }
}

export default async function handler(request, response) {
  try {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST')
      return respond(response, 405, { error: 'method_not_allowed' })
    }
    if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      throw new RequestError(415, 'expected_json')
    }
    if (Number(request.headers['content-length']) > MAX_BODY_BYTES) throw new RequestError(413, 'body_too_large')
    const input = validateInput(await readBody(request))
    const key = process.env.GEMINI_API_KEY?.trim()
    if (!key) throw new RequestError(503, 'live_mode_not_configured')
    const model = process.env.GEMINI_MODEL?.trim().replace(/^models\//u, '') || DEFAULT_MODEL
    const groundedCategory = input.category ?? classify([input.story, ...(input.answers ?? []).map((item) => item.answer)].join(' '))
    const { rights, steps, authority } = offlineResults(groundedCategory, input.language, [])
    const guidance = { rights, steps, authority }
    const result = await askGemini(key, model, input, groundedCategory, guidance)
    const safetyFlag = result.safetyFlag || hasDanger([input.story, ...(input.answers ?? []).map((item) => item.answer)].join(' '))
    if (input.mode === 'followups') return respond(response, 200, { ...result, safetyFlag })
    // Return the hand-written wording for public guidance. The model writes the case-specific complaint.
    return respond(response, 200, {
      category: groundedCategory, ...guidance, complaint: attachFacts(result.complaint, input.confirmedFacts), safetyFlag,
    })
  } catch (error) {
    return respond(response, error instanceof RequestError ? error.status : 500, {
      error: error instanceof RequestError ? error.message : 'server_error',
    })
  }
}

import { classify, offlineResults } from '../utils/offlineResults.js'
import { extractFacts } from '../utils/extractFacts.js'
import { strings } from '../i18n/strings.js'
import { validAiResponse } from './aiContract.js'
import { hasDanger } from './safety.js'

async function requestAI(payload, signal) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal.aborted) abort()
  signal.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, 30_000)
  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error('Live mode unavailable', { cause: `HTTP ${response.status}` })
    const data = await response.json().catch(() => null)
    if (!validAiResponse(payload.mode, data)) throw new Error('Invalid live response', { cause: 'RESPONSE' })
    return data
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Live request timed out', { cause: 'TIMEOUT' })
    throw error
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

function failureCode(error) {
  return typeof error?.cause === 'string' ? error.cause : 'NETWORK'
}

export async function loadFollowups(language, story, mode, signal) {
  const t = strings[language]
  const facts = extractFacts(story, [])
  let failure
  if (mode === 'live') {
    try {
      return { ...await requestAI({ mode: 'followups', language, story }, signal), facts }
    } catch (error) {
      failure = failureCode(error)
    }
  }
  return {
    category: classify(story), questions: [t.questionWho, t.questionWhen, t.questionProof],
    facts, safetyFlag: hasDanger(story), fallback: mode === 'live', failure,
  }
}

export async function loadResults(language, flow, signal) {
  const { story, answers, confirmedFacts, category, mode } = flow
  let failure
  if (mode === 'live') {
    try {
      return await requestAI({
        mode: 'results', language, story, answers: answers.filter(({ answer }) => answer.trim()), confirmedFacts, category,
      }, signal)
    } catch (error) {
      failure = failureCode(error)
    }
  }
  return {
    ...offlineResults(category, language, confirmedFacts),
    safetyFlag: hasDanger([story, ...answers.map((item) => item.answer)].join(' ')),
    fallback: mode === 'live', failure,
  }
}

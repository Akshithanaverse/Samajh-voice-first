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
    if (!response.ok) throw new Error('Live mode unavailable')
    const data = await response.json()
    if (!validAiResponse(payload.mode, data)) throw new Error('Invalid live response')
    return data
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

export async function loadFollowups(language, story, mode, signal) {
  const t = strings[language]
  const facts = extractFacts(story, [])
  if (mode === 'live') {
    try {
      return { ...await requestAI({ mode: 'followups', language, story }, signal), facts }
    } catch {
      // Continue from the current story with offline questions.
    }
  }
  return {
    category: classify(story), questions: [t.questionWho, t.questionWhen, t.questionProof],
    facts, safetyFlag: hasDanger(story), fallback: mode === 'live',
  }
}

export async function loadResults(language, flow, signal) {
  const { story, answers, confirmedFacts, category, mode } = flow
  if (mode === 'live') {
    try {
      return await requestAI({ mode: 'results', language, story, answers, confirmedFacts, category }, signal)
    } catch {
      // Preserve the user's confirmed facts when completing offline.
    }
  }
  return {
    ...offlineResults(category, language, confirmedFacts),
    safetyFlag: hasDanger([story, ...answers.map((item) => item.answer)].join(' ')),
    fallback: mode === 'live',
  }
}

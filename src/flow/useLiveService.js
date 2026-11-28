import { classify, offlineResults } from '../utils/offlineResults.js'
import { extractFacts } from '../utils/extractFacts.js'
import { strings } from '../i18n/strings.js'

export async function loadFollowups(language, story) {
  const t = strings[language]
  return { category: classify(story), questions: [t.questionWho, t.questionWhen, t.questionProof], facts: extractFacts(story, []) }
}

export async function loadResults(language, flow) {
  return offlineResults(flow.category, language, flow.confirmedFacts)
}

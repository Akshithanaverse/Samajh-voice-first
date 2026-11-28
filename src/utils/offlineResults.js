import knowledge from '../data/knowledge.json' with { type: 'json' }
import { strings } from '../i18n/strings.js'

const categories = {
  gig: /deactivat|gig work|delivery (?:app|partner)|account (?:blocked|suspended)|ऐप.*बंद|अकाउंट.*बंद|ఖాతా.*నిలి|డెలివరీ/iu,
  medical: /hospital|medical bill|अस्पताल|इलाज.*बिल|ఆసుపత్రి/iu,
  loan: /loan|lender|emi|recovery agent|ऋण|कर्ज|क़र्ज़|वसूली|రుణ|అప్పు/iu,
  tenancy: /deposit|landlord|rent(?:al|ed)?\b|kiraya|किराय|मकान मालिक|जमा राशि|అద్దె|డిపాజిట్/iu,
  wages: /wage|salary|domestic work|unpaid pay|pagaar|pagar|मज़दूरी|मजदूरी|तनख़्वाह|वेतन|జీతం|కూలి/iu,
  consumer: /refund|defective|purchase|seller|consumer|खरीद|विक्रेता|खराब सामान|వినియోగదారు|కొనుగోలు/iu,
}

export function classify(story) {
  return Object.entries(categories).find(([, pattern]) => pattern.test(story))?.[0] ?? 'other'
}

const requests = {
  wages: ['Unpaid wages', 'Please review my wage complaint and provide a written response about any payment outstanding.'],
  tenancy: ['Rental security deposit', 'Please review my request for return of the deposit and provide a written explanation of any deductions.'],
  loan: ['Loan recovery conduct', 'Please investigate my concerns about recovery contact, stop any inappropriate contact, and respond in writing.'],
  medical: ['Hospital billing dispute', 'Please provide an itemised bill and review the charges I dispute.'],
  gig: ['Platform deactivation or earnings dispute', 'Please explain the platform decision in writing and review my account and any outstanding earnings.'],
  consumer: ['Consumer grievance', 'Please investigate my complaint and explain what remedy is available.'],
  other: ['Request for review of a grievance', 'Please review my complaint, advise on the appropriate process, and respond in writing.'],
}

export function buildComplaint(category, confirmedFacts) {
  const [title, request] = requests[category] ?? requests.other
  const labels = { party: 'Person or organisation', date: 'When it happened', amount: 'Amount in dispute' }
  const supplied = new Map(confirmedFacts.map(({ kind, value }) => [kind, value]))
  const facts = Object.entries(labels).map(([kind, label]) => `${label}: ${supplied.get(kind) || '[Add if known]'}`).join('\n')
  return {
    title,
    body: `[Your name]\n[Your address]\n[Date]\n\nDear Sir or Madam,\n\nI request a review of the matter described below.\n\n${facts}\n\nWhat happened: [Add a short description in your own words]\nSupporting documents: [List any relevant documents]\n\n${request}\n\nYours faithfully,\n[Your name]`,
  }
}

export function offlineResults(category, language, confirmedFacts) {
  const t = strings[language]
  const entry = knowledge[category]?.[language] ?? {
    rights: t.generalRights, steps: t.generalSteps, authority: { name: t.generalAuthority, howToReach: t.generalContact },
  }
  return { category, ...entry, complaint: buildComplaint(category, confirmedFacts), safetyFlag: false }
}

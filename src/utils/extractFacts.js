const MONTHS = String.raw`(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sep|sept|oct|nov|dec|जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर|జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్)`
const DATE = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:(?:\p{Nd}{1,2}(?:st|nd|rd|th)?\s+)?${MONTHS}(?:\s+\p{Nd}{1,2}(?:st|nd|rd|th)?)?(?:[ ,]+\p{Nd}{4})?|\p{Nd}{1,4}[/.-]\p{Nd}{1,2}[/.-]\p{Nd}{1,4}|last (?:week|month|year)|(?:\p{Nd}+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:days?|weeks?|months?|years?)\s+ago|पिछले महीने|पिछले हफ्ते|గత నెల|గత వారం)(?![\p{L}\p{M}\p{N}])`, 'iu')
const DIGITS = String.raw`(?:\p{Nd}+(?:[,.]\p{Nd}+)*)`
const MONEY_UNIT = String.raw`(?:rupees?|rupay|rupaye|inr|rs\.?|रुपये|रुपए|रुपया|रूपये|रूपए|రూపాయలు|రూపాయల|రూపాయి)`
const NUMBER_WORD = String.raw`(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|lakhs|crore|million|and|hazaar|hazar|sau|atharah|athara|pachis|pachchis|bees|das|paanch|panch|aath|pandrah|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह|अठारह|अट्ठारह|उन्नीस|बीस|पच्चीस|तीस|चालीस|पचास|सौ|हज़ार|हजार|लाख|करोड़|ఒకటి|ఒక|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది|పది|పదిహేను|పద్దెనిమిది|ఇరవై|ముప్పై|యాభై|వంద|వెయ్యి|వేల|లక్ష|లక్షలు)`
const NUMBER = String.raw`(?:${DIGITS}(?:[\s-]+${NUMBER_WORD}){0,4}|${NUMBER_WORD}(?:[\s-]+${NUMBER_WORD}){0,5})`
const MONEY = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:₹\s*${NUMBER}|(?:INR|Rs\.?)\s*${NUMBER}|${NUMBER}\s*${MONEY_UNIT})(?![\p{L}\p{M}\p{N}])`, 'iu')
const SCALE = String.raw`(?:thousands?|lakhs?|crores?|hazaar|hazar|हज़ार|हजार|लाख|करोड़|వేల|వెయ్యి|లక్ష)`
const SCALED_AMOUNT = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])${NUMBER}\s+${SCALE}(?![\p{L}\p{M}\p{N}]|\s+(?:calls?|people|workers?|days?|weeks?|months?)\b)`, 'iu')
const BARE_AMOUNT = new RegExp(String.raw`^${NUMBER}$`, 'iu')
const MISSING = /^(?:no|none|nothing|unknown|not sure|i don.?t know|nahi|nahin|pata nahi|नहीं|पता नहीं|లేదు|తెలియదు)[.!। ]*$/iu
const PARTY_PREFIX = /^(?:it(?:'s| is) (?:about )?|(?:it is about|the name is|his name is|her name is)\s+|नाम है\s+|పేరు\s+)/iu

function clean(value = '') {
  return value.trim().replace(/^[ .,!।]+|[ .,!।]+$/gu, '')
}

export function questionKind(question) {
  if (/who|whose|employer|landlord|lender|hospital|name|person|platform|किस|नाम|ఎవ|పేరు|యజమాని/iu.test(question) &&
      !/when|how much|proof|receipt|message|कब|कितनी|सबूत|रसीद|संदेश|ఎప్పుడు|ఎంత|ఆధార|రసీదు/iu.test(question)) return 'party'
  return null
}

export function correctionValue(kind, response) {
  const text = clean(response)
  if (!text || MISSING.test(text) || text.length > 140) return ''
  if (kind === 'amount') {
    const amount = clean(text.match(MONEY)?.[0] ?? '')
    return amount || text.match(SCALED_AMOUNT)?.[0] || (BARE_AMOUNT.test(text) ? text : '')
  }
  if (kind === 'date') return text.match(DATE)?.[0] ?? text
  return clean(text.replace(PARTY_PREFIX, ''))
}

export function extractFacts(story, answers) {
  const responses = answers.map(({ answer }) => answer)
  const timing = answers.find(({ question }) => /when|how much|amount|कब|कितनी|रकम|ఎప్పుడు|ఎంత/iu.test(question))
  const partyAnswer = answers.find(({ question }) => questionKind(question) === 'party')
  const sources = [...responses, story]
  const amount = sources.map((source) => source.match(MONEY)?.[0]).find(Boolean) ||
    timing?.answer.match(SCALED_AMOUNT)?.[0] ||
    timing?.answer.split(/[!?।]|\.(?=\s|$)/u).map((part) => correctionValue('amount', part)).find(Boolean)
  const date = sources.map((source) => source.match(DATE)?.[0]).find(Boolean)
  const party = correctionValue('party', partyAnswer?.answer)
  return Object.entries({ amount, date, party })
    .filter(([, value]) => value)
    .map(([kind, value]) => ({ kind, value: clean(value) }))
}

export function yesOrNo(text) {
  const first = text.trim().toLowerCase().match(/^[\p{L}\p{M}]+/u)?.[0]
  if (['yes', 'yeah', 'yep', 'haan', 'haanji', 'han', 'ha', 'हाँ', 'हां', 'जी', 'avunu', 'అవును'].includes(first)) return true
  if (['no', 'nope', 'nahi', 'nahin', 'nahiin', 'नहीं', 'नही', 'kaadu', 'kadu', 'కాదు', 'లేదు'].includes(first)) return false
  return null
}


export function containsFinancialDetail(value) {
  return /\p{N}/u.test(value) || MONEY.test(value) || SCALED_AMOUNT.test(value) || /\b(?:hundred|thousand|lakh|crore|million)\s+(?:rupees?|inr)\b/iu.test(value)
}

export function redactCaseDetails(story, answers, confirmedFacts) {
  const values = [...extractFacts(story, answers), ...confirmedFacts].map(({ value }) => value)
  const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  const literal = values.length
    ? new RegExp(values.sort((a, b) => b.length - a.length).map(escape).join('|'), 'giu')
    : null
  const money = new RegExp(MONEY.source, 'giu')
  const date = new RegExp(DATE.source, 'giu')
  const scaled = new RegExp(SCALED_AMOUNT.source, 'giu')
  function redact(value) {
    const noFacts = literal ? value.replace(literal, '[detail]') : value
    return noFacts.replace(money, '[detail]').replace(scaled, '[detail]').replace(date, '[detail]').replace(/\p{N}+(?:[.,/:-]\p{N}+)*/gu, '[detail]')
  }
  return {
    story: redact(story),
    answers: answers.map(({ question, answer }) => ({ question: redact(question), answer: redact(answer) })),
  }
}

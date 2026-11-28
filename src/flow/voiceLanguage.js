const names = {
  en: /^(?:english|अंग्रेज़ी|अंग्रेजी|इंग्लिश|ఆంగ్లం|ఇంగ్లీష్|angrezi|inglish)$/iu,
  hi: /^(?:hindi|hindee|हिन्दी|हिंदी|హిందీ|హింది)$/iu,
  te: /^(?:telugu|telegu|तेलुगु|तेलुगू|తెలుగు)$/iu,
}

export function spokenLanguage(text) {
  const normalized = text.trim().replace(/[.!?।,]+/gu, ' ').trim()
  const english = normalized.match(/^(?:please\s+)?(?:speak|talk|switch|change(?:\s+the\s+language)?)(?:\s+(?:in|to))?\s+(.+?)(?:\s+please)?$/iu)
  const hindi = normalized.match(/^(.+?)\s+(?:में\s+(?:बोलो|बोलें|बोलिए|बात करो|बात कीजिए)|(?:me|mein)\s+(?:bolo|boliye|baat karo))$/iu)
  const telugu = normalized.match(/^(.+?)(?:\s+లో|లో|\s+lo)\s+(?:మాట్లాడు|మాట్లాడండి|చెప్పండి|cheppandi|matladandi)$/iu)
  const name = (english ?? hindi ?? telugu)?.[1]
  return name ? Object.entries(names).find(([, pattern]) => pattern.test(name))?.[0] ?? null : null
}

export function localizedQuestions(questions, answered, strings) {
  const defaults = [strings.questionWho, strings.questionWhen, strings.questionProof]
  return questions.map((question, index) => {
    if (index < answered) return question
    if (/proof|receipt|evidence|message|सबूत|रसीद|संदेश|ఆధార|రసీదు|సందేశ/iu.test(question)) return strings.questionProof
    if (/when|amount|how much|कब|रकम|कितनी|ఎప్పుడు|ఎంత/iu.test(question)) return strings.questionWhen
    if (/who|name|whose|किस|नाम|ఎవ|పేరు/iu.test(question)) return strings.questionWho
    return defaults[index]
  })
}

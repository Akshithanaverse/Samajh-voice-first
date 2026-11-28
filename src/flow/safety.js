const DANGER = /\b(?:danger|threat\w*|violence|hit me|hurt me|kill\w*|attack\w*|beat me|dhamki|maar dega|maar dunga|khatra|unsafe)\b|धमकी|मार देगा|मार दूँगा|जान से मार|खतरे|ख़तरे|खतरा|ख़तरा|हिंसा|बेదిరి|బెదిరి|ప్రమాద|హింస|చంప|గాయపరుస్త/iu

const WOMEN = /\b(?:woman|women|girl|female|my husband|sexual|domestic violence|mahila|aurat|ladki)\b|महिला|लड़की|मेरे पति|घरेलू हिंसा|మహిళ|అమ్మాయి|నా భర్త|గృహ హింస/iu

export const hasDanger = (text) => DANGER.test(text)
export const offersWomenHelpline = (text) => WOMEN.test(text)

import knowledge from './knowledge.json' with { type: 'json' }
import { strings } from '../i18n/strings.js'

const samples = {
  wages: {
    en: ['Unpaid domestic work', 'I cleaned homes for Meera. She has not paid me for my work since July. I have asked several times.', 'Meera, who hired me for housework', 'July', 'eighteen thousand rupees', 'I have WhatsApp messages about my pay.'],
    hi: ['घरेलू काम की बकाया मज़दूरी', 'मैं मीरा के घर की सफ़ाई करती थी। जुलाई से उन्होंने मेरी मज़दूरी नहीं दी है। मैंने कई बार माँगा है।', 'मीरा, जिन्होंने मुझे घर के काम के लिए रखा', 'जुलाई', 'अठारह हज़ार रुपये', 'मेरे पास मज़दूरी के बारे में WhatsApp संदेश हैं।'],
    // TODO: proofread Telugu.
    te: ['ఇంటి పనికి బకాయి జీతం', 'నేను మీరా ఇంట్లో శుభ్రం చేసేదాన్ని. జూలై నుంచి జీతం ఇవ్వలేదు. చాలాసార్లు అడిగాను.', 'ఇంటి పనికి నన్ను పెట్టుకున్న మీరా', 'జూలై', 'పద్దెనిమిది వేల రూపాయలు', 'జీతం గురించి WhatsApp సందేశాలు ఉన్నాయి.'],
    title: 'Request for help with unpaid domestic work wages',
    body: 'I request assistance recovering my unpaid wages for domestic work. I worked for Meera, and payment has been outstanding since July. The amount I am claiming is INR 18,000. I can share the WhatsApp messages concerning my pay. Please review my complaint and let me know how I can pursue payment.',
  },
  tenancy: {
    en: ['Withheld rental deposit', 'I moved out of my rented flat in August. My landlord Ravi kept the deposit without giving me a written reason.', 'Ravi, my landlord', 'August', 'twenty-five thousand rupees', 'I have the rental agreement and bank transfer receipt.'],
    hi: ['किराये की जमा राशि रोकी गई', 'अगस्त में मैंने किराये का मकान खाली किया। मकान मालिक रवि ने जमा राशि रोक ली। उन्होंने लिखकर कोई वजह नहीं बताई।', 'रवि, मेरे मकान मालिक', 'अगस्त', 'पच्चीस हज़ार रुपये', 'मेरे पास किराये का समझौता और बैंक से पैसे भेजने की रसीद है।'],
    te: ['తిరిగి ఇవ్వని అద్దె డిపాజిట్', 'ఆగస్టులో అద్దె ఇల్లు ఖాళీ చేశాను. ఇంటి యజమాని రవి కారణం రాయకుండా డిపాజిట్ ఉంచుకున్నారు.', 'ఇంటి యజమాని రవి', 'ఆగస్టు', 'ఇరవై ఐదు వేల రూపాయలు', 'నా దగ్గర అద్దె ఒప్పందం, బ్యాంకు రసీదు ఉన్నాయి.'],
    title: 'Request for return of rental security deposit',
    body: 'I moved out of my rented flat in August. My landlord, Ravi, has retained my security deposit of INR 25,000 without providing written reasons. I can provide the rental agreement and proof of payment. I request return of the deposit or a written, itemised explanation of any deductions.',
  },
  loan: {
    en: ['Threats from a loan collector', 'I’m a woman taking calls from a recovery agent for my loan. He threatened to come to my home and hurt me if I missed my EMI.', 'An agent for my lender, Example Finance', 'September', 'eight thousand rupees', 'I have screenshots of threats and the call log.'],
    hi: ['कर्ज़ वसूली करने वाले की धमकी', 'मैं एक महिला हूँ। मेरे कर्ज़ की वसूली करने वाला फ़ोन कर रहा है। उसने धमकी दी कि EMI नहीं देने पर वह मेरे घर आकर मुझे नुकसान पहुँचाएगा।', 'मेरे ऋणदाता एग्ज़ाम्पल फ़ाइनेंस का एजेंट', 'सितंबर', 'आठ हज़ार रुपये', 'मेरे पास धमकी के स्क्रीनशॉट और कॉल का रिकॉर्ड है।'],
    te: ['రుణ వసూలు చేసే వ్యక్తి బెదిరింపులు', 'నేను ఒక మహిళను. రుణ వసూలు చేసే వ్యక్తి నాకు కాల్ చేస్తున్నాడు. EMI కట్టకపోతే ఇంటికి వచ్చి నన్ను గాయపరుస్తానని బెదిరించాడు.', 'నా రుణదాత ఎగ్జాంపుల్ ఫైనాన్స్ ఏజెంట్', 'సెప్టెంబర్', 'ఎనిమిది వేల రూపాయలు', 'బెదిరింపు స్క్రీన్‌షాట్లు, కాల్ వివరాలు ఉన్నాయి.'],
    title: 'Complaint about threatening loan recovery contact',
    body: 'I wish to report threats made by a recovery agent for Example Finance since September. The agent threatened to come to my home and harm me if I missed an EMI. The disputed instalment is INR 8,000. I can provide the messages and call log. Please investigate, stop threatening contact and respond in writing.',
  },
}

export const demoIds = Object.keys(samples)

export function getDemo(id, language) {
  const sample = samples[id]
  const [label, story, party, date, amount, proof] = sample[language]
  const t = strings[language]
  const facts = [{ kind: 'party', value: party }, { kind: 'date', value: date }, { kind: 'amount', value: amount }]
  const answers = [
    { question: t.questionWho, answer: party },
    { question: t.questionWhen, answer: `${date}. ${amount}.` },
    { question: t.questionProof, answer: proof },
  ]
  const safetyFlag = id === 'loan'
  return {
    label, story, answers, facts, safetyFlag,
    results: {
      category: id, ...knowledge[id][language], safetyFlag,
      complaint: {
        title: sample.title,
        body: `[Your name]\n[Your address]\n[Date]\n\nDear Sir or Madam,\n\n${sample.body}\n\nYours faithfully,\n[Your name]`,
      },
    },
  }
}

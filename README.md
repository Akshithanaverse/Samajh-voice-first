# Samajh

**Speak your problem. Get a complaint ready to file.**

Samajh is a voice-first prototype for **India Runs on Voice**. A grievance can be hard to put in writing when the form is unfamiliar, the instructions use legal language, or the person is comfortable speaking a different language. Samajh is designed for domestic workers, daily-wage earners, tenants, first-time borrowers, patients’ families, gig workers and first-time smartphone users.

## What it does

- Listens in English, हिन्दी or తెలుగు. It pauses after roughly 2.5 seconds of silence and asks up to three short follow-ups about the other party, timing or money, and evidence.
- Reads recognized names, dates and amounts back. Say yes or no, or use the on-screen buttons. A “no” asks for that specific detail again. The exact amount stays out of the complaint until confirmed.
- Reads out plain-language rights, next steps and the complaint on demand. Copy the complaint, download it, print it or save it as a PDF through the browser. **Save my spoken account** downloads a timestamped transcript with the follow-up answers.
- Shows a safety interruption for danger or threats, with **112** and, when relevant, the **Women Helpline 181**. The person decides when to continue. [National Portal of India helpline directory](https://www.india.gov.in/directory/helpline)
- Includes three fictional demos in each language. The scripted demo uses local data and on-device voices. An API failure switches the current account to offline guidance and preserves the transcript and confirmed details. At that point, follow-up questions can be skipped or answered by typing.

## Run locally

Use Node.js 22.12+ or 24 LTS.

```sh
npm ci
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. The same process serves `POST /api/ai`, so a separate server is unnecessary. Choose **Try a demo** to start without a key.

For live AI, copy [.env.example](.env.example) to `.env`, set the key, and restart Vite.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-only Google AI Studio API key. Use a project on the Gemini API free tier with billing disabled for zero cost. Leave this empty for a no-key demo. |
| `GEMINI_MODEL` | Optional server-only override. Defaults to `gemini-3.1-flash-lite`, which supports structured JSON and has a free tier. |

[Google AI Studio API keys](https://ai.google.dev/gemini-api/docs/api-key) · [Gemini 3.1 Flash-Lite model and pricing](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite)

## Deploy to Vercel

1. Import the Git repository into a Vercel Hobby project. Keep the project root at the repository root. The checked-in [vercel.json](vercel.json) identifies the Vite build and `api/ai.js` as the single function.
2. Set the Node.js version to 24.x. If you want live AI, add `GEMINI_API_KEY` and, optionally, `GEMINI_MODEL` under the project’s Environment Variables for the environments you plan to demo. Deploy after changing them.
3. Open the deployed HTTPS URL in Chrome on the demo phone. Run a scripted story first, then use a fictional case to test the microphone and live result. An HTTPS origin is needed for microphone access on a phone. A local computer’s HTTP LAN address is suitable for checking the interface only.

[Vercel’s Vite and Functions guide](https://vercel.com/docs/frameworks/frontend/vite)

## Smoke tests

```sh
npm test
npm run build
npm run preview
```

1. **Offline demo.** Open the production preview in Chrome once while connected. Give the service worker a moment to cache the app, then turn off the network and reload. Run the unpaid-wages or rental-deposit story through the result cards. Use **Next** to advance manually if the phone lacks an installed voice.
2. **Safety and confirmation.** Pick the loan-threat story and check for the 112 and 181 links without tapping either link. Continue, answer **No** during read-back, then verify the app asks again about that detail alone.
3. **Fallback.** Start the dev server with an empty key. In the app, tell or type “Mera flat deposit 18,000 rupaye landlord ne nahi diya. I moved out on 5 July.” Verify the **Demo** indicator and small notice. Skip the unanswered questions if desired. Reject the amount, provide a correction, and confirm the new read-back. The complaint should contain the confirmed amount only.
4. **On a phone with a free-tier key.** In Chrome, choose a language, tap the mic and tell a fictional story in Hinglish or Tenglish. Verify that recognition resumes after the questions and that “haan”, “nahi”, “avunu” and “kaadu” work for confirmation. Say “speak in Hindi” during a listening turn to exercise the language switch. Try two noisy or empty recordings and check that typed input and **Try a demo** appear.
5. **Exports.** Copy the complaint, download both text files, and open browser print preview. The print layout contains the complaint letter.

## Assumptions and limitations

- This is an India-wide hackathon prototype. The [knowledge base](src/data/knowledge.json) covers wages, rental deposits, loan recovery, medical billing, gig work and consumer complaints. Local jurisdictions, thresholds, eligibility and applicable procedures can vary. **A legal professional must verify the knowledge base and complaint wording before any real-world use.** Reference points are available from the [National Legal Services Authority](https://nalsa.gov.in/), the [RBI Ombudsman FAQ](https://rbi.org.in/scripts/FAQDisplay.aspx?Id=153), and the [National Consumer Helpline](https://consumerhelpline.gov.in/public/).
- The conversation uses the chosen language. The complaint is drafted in formal English with name, address and date placeholders. The app does not file it. The offline fallback supplies a category template and confirmed details. You may need to add a short account and list supporting documents yourself.
- The first page load needs a reachable server. The production build caches only the app shell and static assets. Offline speech uses locally installed voices, which vary by device. If no matching voice is available, the interface shows the text and lets you tap through. Live recognition may use the browser vendor’s network service. [Web Speech recognition availability](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- Live mode sends the case transcript to Gemini through the server. Samajh has no accounts, database, analytics, audio storage or transcript persistence. Use fictional names and no real personal data. The account download is a text file on the user’s device.
- Chrome on Android is the target for recording. Samajh uses recognition events for the sound bars on touch-first devices to avoid competing for the microphone. On devices where a separate level meter is attempted, the constrained stream stops when recognition ends or capture conflicts. Browsers without recognition get typed input. Browser and OS voices, code-mixed recognition and noise handling vary by device.
- Read-back recognizes a limited set of dates, names and monetary forms. It preserves recognized amounts as spoken text and never converts an ambiguous reading into a number. Keyword-based danger checks can miss phrasing or over-trigger, and the AI safety flag is an additional check. Telugu text is best-effort and marked for proofreading.

## Screenshots

_Add phone screenshots of the language picker, listening screen and complaint result here._

## Next steps

- Test with first-time smartphone users across accents and noise levels, and have native speakers proofread Hindi and Telugu.
- Review the content with legal-aid workers and add state-specific routes where verified.
- Evaluate a native mobile app for on-device recognition and add more Indian languages.

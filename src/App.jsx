import React, { useState } from 'react'
import { LanguageScreen } from './components/LanguageScreen.jsx'
import { MicStage } from './components/MicStage.jsx'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'
import { languages, strings } from './i18n/strings.js'

export default function App() {
  const [language, setLanguage] = useState('en')
  const [showLanguages, setShowLanguages] = useState(true)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState(null)
  const [failures, setFailures] = useState(0)
  const [done, setDone] = useState(false)
  const t = strings[language]
  const locale = languages[language].locale
  const voice = useSpeechSynthesis()
  const mic = useSpeechRecognition(locale, {
    onComplete: complete,
    onError(reason) {
      setError(reason)
      setFailures((count) => count + 1)
      voice.speak(reason === 'blocked' ? t.micBlocked : t.noisy, locale)
    },
  })

  function complete() {
    setDone(true)
    setError(null)
    setFailures(0)
    voice.speak(t.voiceDone, locale)
  }

  function chooseLanguage(choice) {
    mic.cancel()
    setDone(false)
    setError(null)
    setFailures(0)
    document.documentElement.lang = languages[choice].locale
    setLanguage(choice)
    setShowLanguages(false)
    voice.speak(strings[choice].greeting, languages[choice].locale)
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-icon" aria-hidden="true">◖</span> Samajh</div>
        <div className="header-actions">
          <span className="mode">{demo ? t.demoMode : t.live}</span>
          <button className="secondary" onClick={() => { voice.cancel(); mic.cancel(); setShowLanguages(true) }} aria-label={t.language}>{languages[language].name}</button>
        </div>
      </header>
      <main>
        <p className="tagline">{t.tagline}</p>
        {showLanguages ? (
          <LanguageScreen t={t} onChoose={chooseLanguage} onDemo={() => { setDemo(true); chooseLanguage(language) }} />
        ) : (
          <section className="panel">
            <h1>{done ? t.voiceDone : t.greeting}</h1>
            <button className="secondary" onClick={() => voice.speak(t.greeting, locale)}>{t.listen}</button>
            <MicStage t={t} mic={mic} onStart={() => { voice.cancel(); setDone(false); setError(null); mic.start() }}
              error={error} failures={failures} onSubmit={complete} onDemo={() => setShowLanguages(true)} />
          </section>
        )}
        {voice.unavailable && <p role="status" className="notice">{t.speechUnavailable}</p>}
      </main>
      <footer className="site-footer">{t.privacy}</footer>
    </div>
  )
}

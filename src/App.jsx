import React, { useState } from 'react'
import { LanguageScreen } from './components/LanguageScreen.jsx'
import { languages, strings } from './i18n/strings.js'

export default function App() {
  const [language, setLanguage] = useState('en')
  const [showLanguages, setShowLanguages] = useState(true)
  const [demo, setDemo] = useState(false)
  const t = strings[language]

  function chooseLanguage(choice) {
    document.documentElement.lang = languages[choice].locale
    setLanguage(choice)
    setShowLanguages(false)
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-icon" aria-hidden="true">◖</span> Samajh</div>
        <div className="header-actions">
          <span className="mode">{demo ? t.demoMode : t.live}</span>
          <button className="secondary" onClick={() => setShowLanguages(!showLanguages)} aria-label={t.language}>{languages[language].name}</button>
        </div>
      </header>
      <main>
        <p className="tagline">{t.tagline}</p>
        <LanguageScreen t={t} onChoose={chooseLanguage} onDemo={() => setDemo(true)} activeLanguage={showLanguages ? null : language} />
      </main>
      <footer className="site-footer">{t.privacy}</footer>
    </div>
  )
}

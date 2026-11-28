import React from 'react'
import { languages } from '../i18n/strings.js'

export function LanguageScreen({ t, onChoose, onDemo, activeLanguage, onClose }) {
  return (
    <section className="panel welcome-panel" aria-labelledby="language-title">
      <div className="voice-mark" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <h1 id="language-title" tabIndex="-1">{activeLanguage ? t.language : t.welcome}</h1>
      {!activeLanguage && <p>{t.welcomeHint}</p>}
      <div className="language-list">
        {Object.entries(languages).map(([key, language]) => (
          <button key={key} className={key === activeLanguage ? 'selected' : 'language-option'} lang={language.locale} onClick={() => onChoose(key)}>
            {language.name}
          </button>
        ))}
      </div>
      {onDemo && <button className="secondary demo-link" onClick={onDemo}>{t.demo}</button>}
      {onClose && <button className="secondary" onClick={onClose}>{t.back}</button>}
    </section>
  )
}

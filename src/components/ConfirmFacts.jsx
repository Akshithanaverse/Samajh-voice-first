import React from 'react'

export function ConfirmFacts({ t, prompt, onYes, onNo, onSkip, children }) {
  return (
    <section className="panel conversation" aria-labelledby="stage-title">
      <h1 id="stage-title" tabIndex="-1">{prompt}</h1>
      <div className="button-row">
        <button onClick={onYes}>{t.yes}</button>
        <button className="secondary" onClick={onNo}>{t.no}</button>
      </div>
      {children}
      <button className="secondary" onClick={onSkip}>{t.skip}</button>
    </section>
  )
}

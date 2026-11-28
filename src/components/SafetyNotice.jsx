import React from 'react'

export function SafetyNotice({ t, showWomen, onContinue }) {
  return (
    <section className="panel safety-panel" aria-labelledby="stage-title">
      <h1 id="stage-title" tabIndex="-1">{t.safety}</h1>
      <div className="button-row">
        <a className="button" href="tel:112">{t.emergency}</a>
        {showWomen && <a className="button secondary" href="tel:181">{t.women}</a>}
      </div>
      <button className="secondary" onClick={onContinue}>{t.safeContinue}</button>
    </section>
  )
}

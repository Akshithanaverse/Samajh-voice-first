import React, { useState } from 'react'
import { TranscriptBox } from './TranscriptBox.jsx'

export function MicIcon() {
  return (
    <svg viewBox="0 0 32 32" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <rect x="11" y="3" width="10" height="17" rx="5" />
      <path d="M7 15a9 9 0 0 0 18 0M16 24v5m-5 0h10" />
    </svg>
  )
}

export function MicStage({ t, mic, onStart, onSubmit, error, failures, onDemo, onType, offline, onSkip }) {
  const [typed, setTyped] = useState('')
  const [showTyped, setShowTyped] = useState(false)
  const listening = mic.status === 'listening'
  const paused = mic.status === 'paused'
  const typing = showTyped || (!offline && !mic.supported) || error === 'blocked' || failures >= 2

  function submit(event) {
    event.preventDefault()
    if (typed.trim()) {
      setTyped('')
      onSubmit(typed.trim())
    }
  }

  return (
    <div className="mic-stage">
      {!offline && !mic.supported && <p role="status" className="notice">{t.noSpeechRecognition}</p>}
      {error && <p role="status" className="notice">{error === 'blocked' ? t.micBlocked : t.noisy}</p>}
      {!offline && mic.supported && (
        <>
          <button className={listening ? 'mic listening' : 'mic'} type="button"
            onClick={listening || paused ? mic.finish : onStart} aria-label={listening || paused ? t.done : (error ? t.retry : t.tapMic)}>
            <MicIcon />
          </button>
          <p className="mic-label" aria-live="polite">{listening ? t.listening : paused ? t.paused : error ? t.retry : t.tapMic}</p>
          <div className={listening && mic.sound ? 'sound-bars active' : 'sound-bars'} aria-hidden="true"><i /><i /><i /><i /><i /></div>
          {(listening || paused) && (
            <div className="button-row">
              <button className="secondary" onClick={paused ? mic.resume : mic.pause}>{paused ? t.resume : t.pause}</button>
              <button onClick={mic.finish}>{t.done}</button>
            </div>
          )}
        </>
      )}
      {!offline && <TranscriptBox t={t} transcript={mic.transcript} />}
      <div className="button-row">
        {!typing && <button className="secondary" onClick={() => { mic.cancel(); onType?.(); setShowTyped(true) }}>{t.typeInstead}</button>}
        {onSkip && <button className="secondary" onClick={onSkip}>{t.skipQuestion}</button>}
        {failures >= 2 && onDemo && <button className="secondary" onClick={onDemo}>{t.demo}</button>}
      </div>
      {typing && (
        <form className="typed-form" onSubmit={submit}>
          <textarea aria-label={t.useText} rows="3" maxLength="2400" value={typed} onChange={(event) => setTyped(event.target.value)} />
          <button type="submit" disabled={!typed.trim()}>{t.send}</button>
        </form>
      )}
    </div>
  )
}

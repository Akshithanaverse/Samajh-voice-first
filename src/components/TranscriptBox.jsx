import React from 'react'

export function TranscriptBox({ t, transcript }) {
  return (
    <div className="transcript">
      <strong>{t.transcript}</strong>
      <p aria-live="polite" aria-atomic="true">{transcript || t.transcriptEmpty}</p>
    </div>
  )
}

import React, { useState } from 'react'
import { copyText, downloadText, timestamp } from '../utils/exportFiles.js'

function ResultCard({ id, title, t, reading, onListen, children }) {
  return (
    <article className={`result-card ${id}-card`}>
      <div className="result-heading">
        <h2>{title}</h2>
        <button className="secondary" onClick={onListen} aria-label={`${reading ? t.stopReading : t.listen} · ${title}`}>{reading ? t.stopReading : t.listen}</button>
      </div>
      {children}
    </article>
  )
}

export function ResultsCards({ t, locale, results, story, answers, onListen, reading, onRestart }) {
  const [feedback, setFeedback] = useState('')
  const { rights, steps, authority, complaint } = results
  const complaintText = `${complaint.title}\n\n${complaint.body}`
  const readComplaint = () => onListen('complaint', `${complaint.title}. ${complaint.body}`, 'en-IN')

  function save(kind) {
    try {
      const date = new Date()
      if (kind === 'complaint') {
        downloadText(complaintText, `samajh-complaint-${timestamp(date)}.txt`)
        setFeedback(t.draftSaved)
      } else {
        const description = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
        const conversation = answers.filter((item) => item.answer).map(({ question, answer }) => `${question}\n${answer}`)
        const text = [`${t.storyDate} ${description}`, story, conversation.join('\n\n')].filter(Boolean).join('\n\n')
        downloadText(text, `samajh-account-${timestamp(date)}.txt`)
        setFeedback(t.storySaved)
      }
    } catch {
      setFeedback(t.fileError)
    }
  }

  return (
    <section className="results" aria-labelledby="stage-title">
      <div className="panel handoff">
        <h1 id="stage-title" tabIndex="-1">{t.handoff}</h1>
        <button onClick={readComplaint}>{reading === 'complaint' ? t.stopReading : t.readComplaint}</button>
      </div>
      <ResultCard id="rights" title={t.rights} t={t} reading={reading === 'rights'} onListen={() => onListen('rights', rights)}>
        <p>{rights}</p>
      </ResultCard>
      <ResultCard id="steps" title={t.steps} t={t} reading={reading === 'steps'} onListen={() => onListen('steps', [...steps, authority.name, authority.howToReach].join('\n'))}>
        <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        <p><strong>{authority.name}</strong><br />{authority.howToReach}</p>
      </ResultCard>
      <ResultCard id="complaint" title={t.complaint} t={t} reading={reading === 'complaint'} onListen={readComplaint}>
        <div className="complaint-text" lang="en"><h3>{complaint.title}</h3><p>{complaint.body}</p></div>
        <div className="export-actions">
          <button className="secondary" onClick={async () => setFeedback(await copyText(complaintText) ? t.copied : t.copyFailed)}>{t.copy}</button>
          <button className="secondary" onClick={() => save('complaint')}>{t.download}</button>
          <button className="secondary" onClick={() => window.print()}>{t.print}</button>
          <button className="secondary" onClick={() => save('account')}>{t.saveStory}</button>
        </div>
        <p className="export-feedback" role="status">{feedback}</p>
      </ResultCard>
      <p className="closing">{t.closing}</p>
      <div className="button-row"><button className="secondary" onClick={onRestart}>{t.restart}</button></div>
    </section>
  )
}

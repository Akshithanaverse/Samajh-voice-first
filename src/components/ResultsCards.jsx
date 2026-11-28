import React from 'react'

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

export function ResultsCards({ t, results, onListen, reading, onRestart }) {
  const { rights, steps, authority, complaint } = results
  return (
    <section className="results" aria-labelledby="stage-title">
      <div className="panel handoff">
        <h1 id="stage-title">{t.handoff}</h1>
      </div>
      <ResultCard id="rights" title={t.rights} t={t} reading={reading === 'rights'} onListen={() => onListen('rights', rights)}>
        <p>{rights}</p>
      </ResultCard>
      <ResultCard id="steps" title={t.steps} t={t} reading={reading === 'steps'} onListen={() => onListen('steps', [...steps, authority.name, authority.howToReach].join('. '))}>
        <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        <p><strong>{authority.name}</strong><br />{authority.howToReach}</p>
      </ResultCard>
      <ResultCard id="complaint" title={t.complaint} t={t} reading={reading === 'complaint'}
        onListen={() => onListen('complaint', `${complaint.title}. ${complaint.body}`, 'en-IN')}>
        <div className="complaint-text" lang="en"><h3>{complaint.title}</h3><p>{complaint.body}</p></div>
      </ResultCard>
      <p className="closing">{t.closing}</p>
      <div className="button-row"><button className="secondary" onClick={onRestart}>{t.restart}</button></div>
    </section>
  )
}

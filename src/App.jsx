import React, { useEffect, useReducer, useRef, useState } from 'react'
import { ConfirmFacts } from './components/ConfirmFacts.jsx'
import { LanguageScreen } from './components/LanguageScreen.jsx'
import { MicStage } from './components/MicStage.jsx'
import { ResultsCards } from './components/ResultsCards.jsx'
import { SafetyNotice } from './components/SafetyNotice.jsx'
import { TranscriptBox } from './components/TranscriptBox.jsx'
import { demoIds, getDemo } from './data/demoStories.js'
import { flowReducer, initialFlow } from './flow/stateMachine.js'
import { hasDanger, offersWomenHelpline } from './flow/safety.js'
import { localizedQuestions, spokenLanguage } from './flow/voiceLanguage.js'
import { loadFollowups, loadResults } from './flow/useLiveService.js'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'
import { languages, strings } from './i18n/strings.js'
import { correctionValue, extractFacts, yesOrNo } from './utils/extractFacts.js'

export default function App() {
  const [flow, dispatch] = useReducer(flowReducer, initialFlow)
  const [language, setLanguage] = useState('en')
  const [showLanguages, setShowLanguages] = useState(false)
  const [error, setError] = useState(null)
  const [failures, setFailures] = useState(0)
  const [reading, setReading] = useState(null)
  const [promptVersion, setPromptVersion] = useState(0)
  const resumeStoryVoice = useRef(false)
  const primedSpeech = useRef(null)
  const t = strings[language]
  const locale = languages[language].locale
  const { stage, scenario, mode, story, questions, answers, facts, results } = flow
  const sample = scenario ? getDemo(scenario, language) : null
  const voice = useSpeechSynthesis()
  const showWomen = offersWomenHelpline([story, ...answers.map((item) => item.answer)].join(' '))
  const mic = useSpeechRecognition(locale, {
    onComplete: submitSpeech,
    onError(reason) {
      setError(reason)
      setFailures((count) => count + 1)
      voice.speak(reason === 'blocked' ? t.micBlocked : t.noisy, locale, { offline: mode === 'demo' })
    },
  })

  const question = sample?.answers[answers.length]?.question ?? questions[answers.length]
  const fact = facts[0]
  const correction = fact ? t[{ party: 'correctionParty', date: 'correctionDate', amount: 'correctionAmount' }[fact.kind]] : ''
  const confirmation = fact ? t.readBack.replace('{value}', () => fact.value) : ''
  const prompt = {
    story: t.greeting,
    demoStory: sample?.story,
    thanks: t.thanks,
    safety: t.safety,
    question,
    demoAnswer: sample?.answers[answers.length]?.answer,
    confirm: confirmation,
    correct: correction,
    results: t.handoff,
  }[stage]

  function clearInput() {
    voice.cancel()
    mic.cancel()
    setReading(null)
    setError(null)
  }

  function transition(action) {
    clearInput()
    setFailures(0)
    dispatch(action)
  }

  function move(next) {
    transition({ type: 'move', stage: next })
  }

  function startConversation(choice, demoId = null) {
    clearInput()
    setFailures(0)
    setLanguage(choice)
    setShowLanguages(false)
    primedSpeech.current = {
      prompt: strings[choice].greeting,
      locale: languages[choice].locale,
      promise: voice.speak(strings[choice].greeting, languages[choice].locale, { offline: Boolean(demoId) }),
    }
    dispatch({ type: 'begin', scenario: demoId })
  }

  function chooseLanguage(choice) {
    if (stage === 'welcome') {
      startConversation(choice)
      return
    }
    setShowLanguages(false)
    updateLanguage(choice)
  }

  function updateLanguage(choice) {
    if (choice === language) return
    clearInput()
    setFailures(0)
    setLanguage(choice)
    if (!sample && questions.length) {
      dispatch({ type: 'rephrase', questions: localizedQuestions(questions, answers.length, strings[choice]) })
    }
    if (stage === 'results') dispatch({ type: 'move', stage: 'generating' })
  }

  function reset(next) {
    setShowLanguages(false)
    resumeStoryVoice.current = false
    transition({ type: 'reset', stage: next })
  }

  function startMic() {
    voice.cancel()
    setError(null)
    mic.start()
  }

  function addAnswer(text) {
    const answer = { question, answer: text }
    const extracted = sample?.facts ?? extractFacts(story, [...answers, answer])
    transition({ type: 'answer', answer, facts: extracted })
  }

  function submitSpeech(text) {
    setError(null)
    setFailures(0)
    const requested = spokenLanguage(text)
    if (requested) {
      if (stage === 'story') resumeStoryVoice.current = true
      updateLanguage(requested)
      setPromptVersion((version) => version + 1)
      return
    }
    if (stage === 'story') transition({ type: 'story', story: text })
    if (stage === 'question') addAnswer(text)
    if (stage === 'confirm') {
      const decision = yesOrNo(text)
      if (decision === null) {
        setError('yesNo')
        voice.speak(t.yesNoRetry, locale, { offline: mode === 'demo' })
      } else {
        decide(decision)
      }
    }
    if (stage === 'correct') {
      const corrected = correctionValue(fact.kind, text)
      if (corrected) transition({ type: 'corrected', value: corrected })
      else {
        setError('correction')
        voice.speak(correction, locale, { offline: mode === 'demo' })
      }
    }
  }

  function decide(accepted) {
    transition(accepted ? { type: 'confirm', accept: true } : { type: 'correct' })
  }

  function readCard(id, text, chosenLocale = locale) {
    if (reading === id) {
      voice.cancel()
      setReading(null)
      return
    }
    setReading(id)
    voice.speak(text, chosenLocale, { offline: mode === 'demo' }).then((complete) => {
      if (complete) setReading((current) => current === id ? null : current)
    })
  }

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    if (!showLanguages && ['welcome', 'preparing', 'generating'].includes(stage)) return
    document.getElementById(showLanguages ? 'language-title' : 'stage-title')?.focus()
  }, [stage, showLanguages, answers.length, facts.length])

  function finishThanks() {
    if (!flow.safetyShown && (sample?.safetyFlag || hasDanger(story))) {
      transition({ type: 'safety', resume: 'preparing' })
    } else {
      move('preparing')
    }
  }

  useEffect(() => {
    if (showLanguages) return
    let active = true
    let timer
    let controller
    const play = (line) => voice.speak(line, locale, { offline: mode === 'demo' })
    const correctlyPrimed = primedSpeech.current?.locale === locale && primedSpeech.current.prompt === prompt
    const speechLine = stage === 'safety' ? [t.emergencySpeech, showWomen ? t.womenSpeech : ''].filter(Boolean).join(' ') : prompt
    const spoken = correctlyPrimed ? primedSpeech.current.promise : speechLine ? play(speechLine) : Promise.resolve(true)
    primedSpeech.current = null

    function advanceAfterSpeech(next, delay = 0, requireAudio = false) {
      spoken.then((completed) => {
        if (active && completed && (!requireAudio || completed === true)) timer = setTimeout(next, delay)
      })
    }

    if (stage === 'story' && sample) advanceAfterSpeech(() => move('demoStory'), 650, true)
    if (stage === 'story' && !sample && resumeStoryVoice.current) {
      resumeStoryVoice.current = false
      if (mic.supported) advanceAfterSpeech(mic.start, 220)
    }
    if (stage === 'demoStory') advanceAfterSpeech(() => transition({ type: 'story', story: sample.story }), 1000, true)
    if (stage === 'thanks') advanceAfterSpeech(finishThanks, 250, Boolean(sample))
    if (stage === 'preparing') {
      controller = new AbortController()
      const response = sample ? Promise.resolve({
        questions: sample.answers.map((item) => item.question), category: sample.results.category, facts: sample.facts,
      }) : loadFollowups(language, story, mode, controller.signal)
      response.then((data) => {
        if (!active) return
        if (data.fallback) dispatch({ type: 'fallback', failure: data.failure })
        dispatch({ ...data, type: 'followups' })
        if (data.safetyFlag && !flow.safetyShown) {
          dispatch({ type: 'safety', resume: data.questions.length ? 'question' : data.facts.length ? 'confirm' : 'generating' })
        }
      })
    }
    if (stage === 'question' && sample) advanceAfterSpeech(() => move('demoAnswer'), 600, true)
    if (stage === 'demoAnswer') advanceAfterSpeech(() => addAnswer(sample.answers[answers.length].answer), 1000, true)
    if (mode === 'live' && ['question', 'confirm', 'correct'].includes(stage) && mic.supported) {
      advanceAfterSpeech(mic.start, 220)
    }
    if (stage === 'generating') {
      controller = new AbortController()
      const demoResults = sample
        ? (flow.confirmedFacts.length === sample.facts.length ? sample.results : null)
        : null
      const response = demoResults ? Promise.resolve(demoResults) : loadResults(language, flow, controller.signal)
      response.then((data) => {
        if (!active) return
        if (data.fallback) dispatch({ type: 'fallback', failure: data.failure })
        dispatch({ type: 'results', results: data })
        if (data.safetyFlag && !flow.safetyShown) dispatch({ type: 'safety', resume: 'results' })
      })
    }
    if (stage === 'results') advanceAfterSpeech(() => play(t.closing), 550)
    return () => {
      active = false
      clearTimeout(timer)
      controller?.abort()
    }
    // A stage can re-render as the microphone receives speech. Restart only when the prompt changes.
  }, [stage, prompt, language, showLanguages, answers.length, facts.length, promptVersion])

  function openLanguages() {
    if (showLanguages) {
      setShowLanguages(false)
      return
    }
    clearInput()
    setShowLanguages(true)
  }

  let content
  if (showLanguages || stage === 'welcome') {
    content = <LanguageScreen t={t} onChoose={chooseLanguage} activeLanguage={showLanguages ? language : null}
      onClose={showLanguages ? () => setShowLanguages(false) : undefined}
      onDemo={showLanguages ? undefined : () => reset('demoPicker')} />
  } else if (stage === 'demoPicker') {
    content = (
      <section className="panel welcome-panel" aria-labelledby="stage-title">
        <h1 id="stage-title" tabIndex="-1">{t.chooseDemo}</h1>
        <div className="demo-list">
          {demoIds.map((id) => <button key={id} onClick={() => startConversation(language, id)}>{getDemo(id, language).label}</button>)}
        </div>
        <button className="secondary" onClick={() => reset('welcome')}>{t.tryLive}</button>
      </section>
    )
  } else if (stage === 'safety') {
    content = <SafetyNotice t={t} showWomen={showWomen}
      onContinue={() => transition({ type: 'continueSafety' })} />
  } else if (stage === 'results') {
    content = <ResultsCards t={t} locale={locale} results={results} story={story} answers={answers}
      reading={reading} onListen={readCard} onRestart={() => reset('welcome')} />
  } else {
    const isInput = !sample && (['story', 'question', 'correct'].includes(stage) || (stage === 'confirm' && mode === 'live'))
    const demoNext = sample && {
      story: () => move('demoStory'),
      demoStory: () => transition({ type: 'story', story: sample.story }),
      thanks: finishThanks,
      question: () => move('demoAnswer'),
      demoAnswer: () => addAnswer(sample.answers[answers.length].answer),
    }[stage]
    const micPanel = isInput && (
      <MicStage key={`${stage}-${answers.length}-${facts.length}`} t={t} mic={mic} onStart={startMic} onSubmit={submitSpeech}
        error={['noisy', 'blocked'].includes(error) ? error : null} failures={failures} onType={voice.cancel}
        offline={mode === 'demo'} onSkip={stage === 'question' && mode === 'demo' ? () => addAnswer('') : undefined}
        onDemo={() => reset('demoPicker')} />
    )
    const helper = error === 'yesNo' ? t.yesNoRetry : error === 'correction' ? correction : null
    if (stage === 'confirm') {
      content = <ConfirmFacts t={t} prompt={prompt} onYes={() => decide(true)} onNo={() => decide(false)}
        onSkip={() => transition({ type: 'confirm', accept: false })}>
        {helper && <p className="notice" role="status">{helper}</p>}
        {micPanel}
      </ConfirmFacts>
    } else {
      const showDemoAnswer = stage === 'demoAnswer'
      const demoNarration = stage === 'demoStory'
      content = (
        <section className="panel conversation" aria-labelledby="stage-title">
          <h1 id="stage-title" tabIndex="-1" aria-live="polite">{demoNarration ? t.exampleAccount : showDemoAnswer ? t.exampleAnswer : prompt || t.processing}</h1>
          {helper && <p className="notice" role="status">{helper}</p>}
          {(showDemoAnswer || demoNarration) && <TranscriptBox t={t} transcript={prompt} />}
          {stage === 'story' && !sample && <p className="muted">{t.unnamed}</p>}
          {isInput && stage === 'story' && (
            <button className="secondary prompt-replay" onClick={() => {
              mic.cancel()
              voice.speak(t.greeting, locale)
            }}>{t.replayPrompt}</button>
          )}
          {micPanel}
          {demoNext && <button className="secondary" onClick={demoNext}>{t.next}</button>}
          {stage === 'correct' && (
            <div className="button-row">
              {sample && <button onClick={() => transition({ type: 'corrected', value: fact.value })}>{fact.value}</button>}
              <button className="secondary" onClick={() => transition({ type: 'confirm', accept: false })}>{t.skip}</button>
            </div>
          )}
        </section>
      )
    }
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-icon" aria-hidden="true">
          <svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
            <path d="M4 14h1m4-4v8m5-12v16m5-12v8m4-4h1" />
          </svg>
        </span> Samajh</div>
        <div className="header-actions">
          <span className={mode === 'demo' ? 'mode demo-mode' : 'mode'} role="status">{mode === 'demo' ? t.demoMode : t.live}</span>
          <button className="secondary" onClick={openLanguages} aria-label={t.language} aria-expanded={showLanguages}>{languages[language].name}</button>
        </div>
      </header>
      <main>
        <p className="tagline">{t.tagline}</p>
        {flow.fallback && (
          <div className="notice">
            <p role="status">{t.fallback} {flow.failure && <small>({flow.failure})</small>}</p>
            {!showLanguages && ((stage === 'question' && !answers.length) || stage === 'results') && (
              <button className="secondary" onClick={() => transition({ type: 'retryLive' })}>{t.retryLive}</button>
            )}
          </div>
        )}
        {content}
        {voice.unavailable && <p role="status" className="notice">{sample ? t.noVoiceDemo : t.speechUnavailable}</p>}
      </main>
      <footer className="site-footer">{t.privacy}</footer>
    </div>
  )
}

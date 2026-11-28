import { useCallback, useEffect, useRef, useState } from 'react'
import { watchInputLevel } from './inputLevel.js'

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
const SILENCE_MS = 2500
const EMPTY_TIMEOUT_MS = 9000
const FAILURE_CODES = new Set(['no-speech', 'audio-capture', 'network', 'aborted', 'start'])

export function useSpeechRecognition(locale, { onComplete, onError, onTranscript } = {}) {
  const [status, setStatus] = useState('idle')
  const [transcript, setTranscript] = useState('')
  const [sound, setSound] = useState(false)
  const sessionRef = useRef(null)
  const meterAllowed = useRef(!window.matchMedia?.('(pointer: coarse)').matches)
  const callbacks = useRef({})
  callbacks.current = { onComplete, onError, onTranscript }

  const cancel = useCallback(() => {
    sessionRef.current?.close()
    setStatus('idle')
    setTranscript('')
  }, [])

  const start = useCallback(() => {
    if (!Recognition || sessionRef.current) return
    const session = {
      base: '', final: '', interim: '', confidence: [], timer: 0,
      lastText: '', lastActivity: Date.now(), paused: false, engine: null,
      baseConfidence: [], stopMeter: null, lastSound: -Infinity, soundTimer: 0,
    }
    sessionRef.current = session
    const current = () => sessionRef.current === session
    const heard = () => [session.base, session.final, session.interim].filter(Boolean).join(' ').trim()
    function signalSound(now = performance.now()) {
      if (!current() || session.paused || now - session.lastSound < 110) return
      session.lastSound = now
      clearTimeout(session.soundTimer)
      setSound(true)
      session.soundTimer = setTimeout(() => setSound(false), 550)
    }
    function stopMeter() {
      session.stopMeter?.()
      session.stopMeter = null
      clearTimeout(session.soundTimer)
      setSound(false)
    }
    function detach() {
      stopMeter()
      const engine = session.engine
      session.engine = null
      if (!engine) return
      engine.onresult = engine.onend = engine.onerror = engine.onsoundstart = engine.onaudiostart = null
      try { engine.abort() } catch { /* Recognition can already be stopped. */ }
    }
    function close() {
      clearTimeout(session.timer)
      sessionRef.current = null
      detach()
    }
    function fail(reason) {
      close()
      setStatus('idle')
      callbacks.current.onError?.(reason)
    }
    function finish() {
      const text = heard()
      const lowConfidence = session.confidence.length > 0 &&
        session.confidence.every((score) => score < 0.45)
      if (!text || (lowConfidence && !session.interim)) {
        fail('noisy')
        return
      }
      close()
      setTranscript(text)
      setStatus('idle')
      callbacks.current.onComplete?.(text)
    }
    function armTimer() {
      clearTimeout(session.timer)
      const windowMs = heard() ? SILENCE_MS : EMPTY_TIMEOUT_MS
      session.timer = setTimeout(finish, Math.max(0, session.lastActivity + windowMs - Date.now()))
    }
    function open() {
      if (!current() || session.paused || session.engine) return
      const engine = new Recognition()
      session.engine = engine
      engine.lang = locale
      engine.continuous = true
      engine.interimResults = true
      engine.maxAlternatives = 1
      engine.onsoundstart = () => signalSound()
      engine.onaudiostart = () => {
        if (meterAllowed.current && !session.stopMeter) session.stopMeter = watchInputLevel(signalSound)
      }
      engine.onresult = ({ results }) => {
        if (!current() || session.engine !== engine) return
        const final = []
        const interim = []
        const confidence = []
        for (const result of Array.from(results)) {
          if (result.isFinal) {
            final.push(result[0].transcript)
            const score = result[0].confidence
            if (score > 0) confidence.push(score)
          } else {
            interim.push(result[0].transcript)
          }
        }
        session.confidence = [...session.baseConfidence, ...confidence]
        session.final = final.join(' ').trim()
        session.interim = interim.join(' ').trim()
        const text = heard()
        if (text && text !== session.lastText) {
          signalSound()
          session.lastText = text
          session.lastActivity = Date.now()
          setTranscript(text)
          callbacks.current.onTranscript?.(text)
          if (current()) armTimer()
        }
      }
      engine.onerror = ({ error }) => {
        if (!current() || session.engine !== engine) return
        if (session.stopMeter && (error === 'audio-capture' || (error === 'no-speech' && !heard()))) {
          meterAllowed.current = false
          session.base = heard()
          session.baseConfidence = session.confidence
          session.final = session.interim = ''
          detach()
          window.setTimeout(open, 220)
        } else if (error === 'no-speech' && heard()) finish()
        else fail(FAILURE_CODES.has(error) ? 'noisy' : 'blocked')
      }
      engine.onend = () => {
        if (!current() || session.engine !== engine || session.paused) return
        session.base = heard()
        session.baseConfidence = session.confidence
        session.final = session.interim = ''
        if (session.stopMeter && !session.lastText) meterAllowed.current = false
        stopMeter()
        session.engine = null
        window.setTimeout(open, 180)
      }
      try { engine.start() } catch { fail('noisy') }
    }
    session.close = close
    session.finish = finish
    session.pause = () => {
      session.base = heard()
      session.baseConfidence = session.confidence
      session.final = session.interim = ''
      session.paused = true
      clearTimeout(session.timer)
      detach()
      setStatus('paused')
    }
    session.resume = () => {
      session.paused = false
      session.lastActivity = Date.now()
      setStatus('listening')
      armTimer()
      open()
    }
    setTranscript('')
    setStatus('listening')
    armTimer()
    open()
  }, [locale])

  useEffect(() => () => sessionRef.current?.close(), [locale])

  return {
    supported: Boolean(Recognition),
    status,
    sound,
    transcript,
    start,
    cancel,
    finish: () => sessionRef.current?.finish(),
    pause: () => sessionRef.current?.pause(),
    resume: () => sessionRef.current?.resume(),
  }
}

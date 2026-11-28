import { useCallback, useEffect, useRef, useState } from 'react'

export function useSpeechSynthesis() {
  const engine = window.speechSynthesis
  const utteranceRef = useRef(null)
  const finishRef = useRef(null)
  const [speaking, setSpeaking] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  const cancel = useCallback(() => {
    finishRef.current?.(false)
    engine?.cancel()
    setUnavailable(false)
  }, [engine])

  const speak = useCallback((text, locale, { offline = false } = {}) => {
    cancel()
    if (!text) return Promise.resolve(false)
    const primary = locale.toLowerCase().split('-')[0]
    const voices = (engine?.getVoices() ?? []).filter((voice) => {
      return voice.lang.toLowerCase().split(/[-_]/)[0] === primary && (!offline || voice.localService)
    })
    const isExact = (item) => item.lang.replace('_', '-').toLowerCase() === locale.toLowerCase()
    const voice = voices.find((item) => item.localService && isExact(item)) ??
      voices.find(isExact) ?? voices.find((item) => item.localService) ?? voices[0]
    if (!voice || !window.SpeechSynthesisUtterance) {
      setUnavailable(true)
      return Promise.resolve('unavailable')
    }

    const sentences = text.split(/(?<=[.!?।])\s+|\n+/u).map((line) => line.trim()).filter(Boolean)
    if (!sentences.length) return Promise.resolve(false)
    return new Promise((resolve) => {
      let watchdog
      const finish = (completed) => {
        clearTimeout(watchdog)
        finishRef.current = null
        utteranceRef.current = null
        setSpeaking(false)
        resolve(completed)
      }
      function play(index) {
        const utterance = new SpeechSynthesisUtterance(sentences[index].trim())
        utteranceRef.current = utterance
        utterance.voice = voice
        utterance.lang = voice.lang
        utterance.rate = 0.93
        const failed = () => {
          if (finishRef.current !== finish) return
          setUnavailable(true)
          finish('unavailable')
          engine.cancel()
        }
        utterance.onerror = failed
        utterance.onend = () => {
          if (finishRef.current !== finish) return
          clearTimeout(watchdog)
          if (index + 1 < sentences.length) play(index + 1)
          else finish(true)
        }
        watchdog = setTimeout(failed, Math.max(6500, utterance.text.length * 160))
        try {
          engine.speak(utterance)
        } catch {
          failed()
        }
      }
      finishRef.current = finish
      setSpeaking(true)
      play(0)
    })
  }, [cancel, engine])

  useEffect(() => {
    engine?.getVoices()
    return () => {
      finishRef.current?.(false)
      engine?.cancel()
    }
  }, [engine])

  return { speak, cancel, speaking, unavailable }
}

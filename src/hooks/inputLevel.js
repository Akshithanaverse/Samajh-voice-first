export function watchInputLevel(onSound) {
  const AudioEngine = window.AudioContext ?? window.webkitAudioContext
  if (!navigator.mediaDevices?.getUserMedia || !AudioEngine) return null

  let closed = false
  let stream
  let audio
  let frame
  const stop = () => {
    if (closed) return
    closed = true
    cancelAnimationFrame(frame)
    stream?.getTracks().forEach((track) => track.stop())
    audio?.close().catch(() => {})
  }

  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  }).then((input) => {
    if (closed) {
      input.getTracks().forEach((track) => track.stop())
      return
    }
    stream = input
    audio = new AudioEngine()
    const analyser = audio.createAnalyser()
    analyser.fftSize = 512
    const samples = new Float32Array(analyser.fftSize)
    audio.createMediaStreamSource(stream).connect(analyser)
    function measure(now) {
      if (closed) return
      analyser.getFloatTimeDomainData(samples)
      const power = samples.reduce((total, sample) => total + sample * sample, 0) / samples.length
      if (power > 0.0008) onSound(now)
      frame = requestAnimationFrame(measure)
    }
    frame = requestAnimationFrame(measure)
  }).catch(stop)
  return stop
}

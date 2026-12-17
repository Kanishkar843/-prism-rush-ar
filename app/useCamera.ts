import { useEffect, useRef, useState } from 'react'

export function useCamera(enabled: boolean, height: number) {
  const video = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState('Starting camera')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let stream: MediaStream | undefined
    const element = video.current
    setStatus('Starting camera')
    const ended = () => { if (!stopped) setStatus('Camera interrupted') }
    function fail() { if (!stopped) setStatus('Camera unavailable') }
    if (!navigator.mediaDevices || !element) { fail(); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', height: { ideal: height } }, audio: false })
      .then(async result => {
        if (stopped) { result.getTracks().forEach(track => track.stop()); return }
        stream = result
        stream.getVideoTracks().forEach(track => track.addEventListener('ended', ended))
        element.srcObject = result
        await element.play()
        if (!stopped) setStatus('Camera active')
      }).catch(fail)
    return () => {
      stopped = true
      stream?.getTracks().forEach(track => track.stop())
      element.srcObject = null
    }
  }, [enabled, height, attempt])

  return { video, status, restart: () => retry(value => value + 1) }
}

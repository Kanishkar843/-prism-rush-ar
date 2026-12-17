'use client'

import { useEffect, useRef, useState } from 'react'
import { useCamera } from './useCamera'

export function InviteScanner({ accept, close }: { accept: (code: string) => void; close: () => void }) {
  const camera = useCamera(true, 480)
  const [message, setMessage] = useState('')
  const receive = useRef(accept)
  receive.current = accept

  useEffect(() => {
    const worker = new Worker(new URL('./qr.worker.ts', import.meta.url))
    const surface = document.createElement('canvas')
    const context = surface.getContext('2d', { willReadFrequently: true })
    let busy = false
    worker.onerror = () => { busy = true; setMessage('Scanner unavailable. Enter the room code instead.') }
    worker.onmessage = ({ data }: MessageEvent<string | null>) => {
      busy = false
      if (!data) return
      try {
        const url = new URL(data)
        const code = url.searchParams.get('room')
        if (url.origin === location.origin && code && /^[A-F0-9]{6}$/.test(code)) {
          receive.current(code)
          return
        }
      } catch { /* Ignore QR payloads that are not URLs. */ }
      setMessage('Use a Prism Rush invitation from this site.')
    }
    const interval = window.setInterval(() => {
      const video = camera.video.current
      if (!context || !video?.videoWidth || busy || document.hidden) return
      surface.width = Math.min(480, video.videoWidth)
      surface.height = Math.round(surface.width * video.videoHeight / video.videoWidth)
      context.drawImage(video, 0, 0, surface.width, surface.height)
      const pixels = context.getImageData(0, 0, surface.width, surface.height)
      busy = true
      worker.postMessage({ pixels }, [pixels.data.buffer])
    }, 250)
    return () => { clearInterval(interval); worker.terminate() }
  }, [camera.video])

  return <section aria-label="Invitation scanner">
    <div className="field"><video ref={camera.video} muted autoPlay playsInline /></div>
    <p role="status">{message || camera.status}</p>
    <button onClick={camera.restart}>Retry camera</button>
    <button onClick={close}>Close scanner</button>
  </section>
}

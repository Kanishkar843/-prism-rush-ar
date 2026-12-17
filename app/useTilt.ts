import { useEffect, useRef, useState } from 'react'
import { cameraOrientation, relativeAim } from './orientation'

const center = { x: 0, y: 0, roll: 0 }
type Orientation = ReturnType<typeof cameraOrientation>

export function useTilt(enabled: boolean, sensitivity = 1) {
  const [active, setActive] = useState(false)
  const [quality, setQuality] = useState('Off')
  const [aim, setAim] = useState(center)
  const origin = useRef<Orientation | null>(null)
  const recenter = () => { origin.current = null; setAim(center) }

  async function toggle() {
    if (active) {
      setActive(false)
      setQuality('Off')
      return
    }
    try {
      const api = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }
      if (api.requestPermission && await api.requestPermission() !== 'granted') {
        setQuality('Permission denied')
        return
      }
      recenter()
      setQuality('Waiting for sensor')
      setActive(true)
    } catch {
      setQuality('Unavailable')
    }
  }

  useEffect(() => {
    if (!active || !enabled) return
    let filtered: Orientation | null = null
    let latest = performance.now()
    const reset = () => { filtered = null; recenter() }
    reset()
    const orientation = window.screen.orientation
    const update = (event: DeviceOrientationEvent) => {
      if (document.hidden || event.alpha === null || event.beta === null || event.gamma === null) return
      const now = performance.now()
      const incoming = cameraOrientation(event.alpha, event.beta, event.gamma, orientation?.angle ?? Number(window.orientation ?? 0))
      origin.current ??= incoming.clone()
      if (!filtered || now - latest > 1200) filtered = incoming
      else filtered.slerp(incoming, 1 - Math.exp(-(now - latest) / 100))
      latest = now
      const angles = relativeAim(origin.current, filtered)
      const cap = (angle: number) => Math.max(-14, Math.min(14, angle * 28 * sensitivity))
      setAim({ x: cap(angles.y), y: -cap(angles.x), roll: angles.z })
      setQuality('Tracking')
    }
    const watchdog = window.setInterval(() => {
      if (performance.now() - latest <= 1200) return
      setAim(center)
      setQuality('Sensor idle · touch available')
    }, 600)
    window.addEventListener('deviceorientation', update)
    window.addEventListener('orientationchange', reset)
    orientation?.addEventListener('change', reset)
    return () => {
      clearInterval(watchdog)
      window.removeEventListener('deviceorientation', update)
      window.removeEventListener('orientationchange', reset)
      orientation?.removeEventListener('change', reset)
    }
  }, [active, enabled, sensitivity])

  return { aim: active && enabled ? aim : center, active, toggle, recenter, quality }
}

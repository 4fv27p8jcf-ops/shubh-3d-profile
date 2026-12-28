import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

// Minimal dark preloader tied to Three's LoadingManager progress (useProgress).
// Fades out smoothly once me.glb and textures are parsed, with a safety fallback
// so cached/mobile reloads never hang on a black screen.
export default function LoadingScreen() {
  const { active, progress, loaded, total } = useProgress()
  const [reached, setReached] = useState(false)
  const [hiding, setHiding] = useState(false)
  const [removed, setRemoved] = useState(false)
  const peak = useRef(0)
  peak.current = Math.max(peak.current, Math.min(Math.max(progress, 0), 100))

  useEffect(() => {
    if (progress >= 100 || (!active && loaded > 0 && loaded >= total)) {
      setReached(true)
    }
  }, [active, progress, loaded, total])

  // Safety fallback for fast cached reloads where progress events may settle early.
  useEffect(() => {
    if (reached) return
    const fallback = setTimeout(() => setReached(true), 8000)
    return () => clearTimeout(fallback)
  }, [reached])

  useEffect(() => {
    if (!reached) return
    const t1 = setTimeout(() => setHiding(true), 220)
    const t2 = setTimeout(() => setRemoved(true), 860)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [reached])

  if (removed) return null

  const pct = Math.round(peak.current)

  return (
    <div className={`loading-screen${hiding ? ' is-hidden' : ''}`} aria-hidden="true">
      <div className="loading-inner">
        <span className="loading-mark">Dr. Shubham Kumar</span>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  )
}

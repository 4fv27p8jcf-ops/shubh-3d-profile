import { useEffect, useState } from 'react'

// Static cached film-grain texture generated once on an offscreen 2D canvas.
// Zero extra WebGL context, zero per-frame feTurbulence re-rendering, and zero animation loops.
export default function NoiseOverlay() {
  const [grainUrl, setGrainUrl] = useState<string | null>(null)

  useEffect(() => {
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(size, size)
    const data = img.data
    let seed = 1337
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(rand() * 255)
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 18
    }
    ctx.putImageData(img, 0, 0)
    setGrainUrl(canvas.toDataURL('image/png'))
  }, [])

  if (!grainUrl) return null

  return (
    <div
      aria-hidden="true"
      data-noise-overlay="static-v1"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 100,
        backgroundImage: `url(${grainUrl})`,
        backgroundRepeat: 'repeat',
        backgroundSize: '256px 256px',
        mixBlendMode: 'overlay',
        opacity: 0.75,
      }}
    />
  )
}

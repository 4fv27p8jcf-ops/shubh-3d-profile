import { Suspense, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { motion, useScroll, useTransform } from 'framer-motion'
import * as THREE from 'three'
import Scene from './scene/Scene'
import NoiseOverlay from './ui/NoiseOverlay'
import Resume from './ui/Resume'
import Works from './ui/Works'
import LoadingScreen from './ui/LoadingScreen'
import { useStore } from './store'

function Backdrop() {
  // 点击空白处收起详情
  const setActive = useStore((s) => s.setActive)
  return (
    <mesh position={[0, 0, -40]} onClick={() => setActive(null)}>
      <planeGeometry args={[600, 300]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

type Lang = 'en' | 'zh'

const EN_COPY = {
  title: 'About Shubham',
  paragraphs: [
    'Hi, I’m Shubham — a doctor and tech geek from India. Currently pursuing my PG residency while building my own niche in medtech.',
  ],
}

const COPY: Record<Lang, { title: string; paragraphs: string[] }> = {
  en: EN_COPY,
  zh: EN_COPY,
}

function Hero({ lang }: { lang: Lang }) {
  const { title, paragraphs } = COPY[lang]
  const aboutRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: aboutRef,
    offset: ['start 0.6', 'start start'],
  })
  const opacity = useTransform(scrollYProgress, [0, 0.55], [1, 0])
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -72])
  const bodyY = useTransform(scrollYProgress, [0, 1], [0, -40])
  return (
    <section className="hero">
      <div className="hero-text-scrim" aria-hidden="true" />
      <motion.div
        className="about"
        lang={lang}
        ref={aboutRef}
        style={{ opacity }}
      >
        <div className="about-intro">
          <motion.h1 className="about-title" style={{ y: titleY }}>
            {title}
          </motion.h1>
          {paragraphs.map((p, i) => (
            <motion.p key={i} className="about-body" style={{ y: bodyY }}>
              {p}
            </motion.p>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

function LangToggle({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
  return (
    <button className="lang-toggle" onClick={onToggle} aria-label="切换语言 / Switch language">
      {lang === 'en' ? '中文' : 'EN'}
    </button>
  )
}

export default function App() {
  const [lang] = useState<Lang>('en')
  const { scrollY } = useScroll()
  // Works veil: gently dims the 3D scene as Works scrolls in (no expensive backdrop-filter blur).
  const worksRef = useRef(null)
  const { scrollYProgress: worksProgress } = useScroll({
    target: worksRef,
    offset: ['start end', 'start center'],
  })
  const fogBg = useTransform(
    worksProgress,
    [0, 1],
    ['rgba(8, 11, 18, 0)', 'rgba(8, 11, 18, 0.56)']
  )
  // Scroll scrim darkens right rail softly for Résumé legibility.
  const scrimOpacity = useTransform(scrollY, [0, 520], [0, 0.48])
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const railOpacity = useTransform(scrollY, [vh * 0.5, vh * 1.1], [0, 1])

  return (
    <>
      <LoadingScreen />

      <div className="scene-bg">
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={[1, 1.5]}
          camera={{ position: [0, 5, 19], fov: 39, near: 0.1, far: 500 }}
          gl={{
            powerPreference: 'high-performance',
            antialias: true,
            stencil: false,
            depth: true,
            toneMapping: THREE.ACESFilmicToneMapping,
          }}
        >
          <color attach="background" args={['#0a0e16']} />
          <Suspense fallback={null}>
            <Backdrop />
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      <motion.div className="scrim" style={{ opacity: scrimOpacity }} aria-hidden="true" />
      <div className="bottom-ground-fade" aria-hidden="true" />
      <motion.div className="stage-fog" style={{ background: fogBg }} aria-hidden="true" />
      <motion.div className="glass-rail" style={{ opacity: railOpacity }} aria-hidden="true" />

      <NoiseOverlay />

      <main className="content">
        <Hero lang={lang} />
        <Resume lang={lang} />
        <Works lang={lang} innerRef={worksRef} />
      </main>
    </>
  )
}

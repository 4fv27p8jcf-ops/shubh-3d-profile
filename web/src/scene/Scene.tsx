import { Suspense, useMemo, useRef, useEffect, type MutableRefObject } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import { EffectComposer, Bloom, DepthOfField, SMAA } from '@react-three/postprocessing'
import * as THREE from 'three'
import Env from './Env'
import { FOCUS_POINTS, FRAMES_PER_NODE } from '../data/focusPoints'

useGLTF.preload(`${import.meta.env.BASE_URL}models/me.glb`)
useTexture.preload(`${import.meta.env.BASE_URL}images/studio-coat-bg.webp`)

// Subtle optical AR lens glare shader clipped inside a rounded Wayfarer lens opening.
// Transparent, depthWrite=false, castShadow=false so the eyes stay crisp and visible.
const AR_GLARE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const AR_GLARE_FRAG = /* glsl */ `
  uniform vec2 uShift;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    // Slight Wayfarer taper: slightly wider at top, rounder at bottom
    float taper = mix(1.06, 0.96, vUv.y);
    vec2 q = vec2(p.x * taper, p.y);
    // Rounded-rectangle SDF mask so glare never extends past the acetate frame rim
    vec2 d = abs(q) - vec2(0.62, 0.56);
    float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.30;
    float edgeMask = 1.0 - smoothstep(-0.08, 0.02, sdf);
    if (edgeMask <= 0.001) discard;

    // Subtle diagonal anti-reflective sheen bands reacting to pointer + camera angle
    float diag = (p.x * 0.72 + p.y * 0.69) + uShift.x * 0.68 - uShift.y * 0.42;
    float band1 = exp(-pow((diag - 0.14) / 0.30, 2.0));
    float band2 = exp(-pow((diag + 0.36) / 0.16, 2.0)) * 0.52;
    float sheen = (band1 + band2);

    // Faint cool-cyan / hint-of-violet AR coating tint + delicate top-rim Fresnel glint
    vec3 arCol = mix(vec3(0.68, 0.86, 1.0), vec3(0.72, 0.70, 0.96), smoothstep(-0.4, 0.6, p.y));
    float rimGlint = smoothstep(0.55, 0.98, p.y) * 0.28 * (0.6 + 0.4 * band1);
    float alpha = (sheen + rimGlint) * edgeMask * uStrength;
    gl_FragColor = vec4(arCol * alpha, alpha);
  }
`

// Soft-focus white coat mounted in 3D space behind and slightly off-center from the bust.
// Applies subtle depth parallax relative to the bust driven by pointer + scroll refs (no re-renders).
function WhiteCoatBackdrop({
  pointerRef,
  frameRef,
}: {
  pointerRef: MutableRefObject<{ x: number; y: number }>
  frameRef: MutableRefObject<number>
}) {
  const tex = useTexture(`${import.meta.env.BASE_URL}images/studio-coat-bg.webp`)
  tex.colorSpace = THREE.SRGBColorSpace
  const meshRef = useRef<THREE.Mesh>(null)
  const cur = useRef({ x: 0, y: 0 })
  useFrame((_, dt) => {
    const m = meshRef.current
    if (!m) return
    const cdt = Math.min(dt, 0.05)
    const ease = 1 - Math.pow(0.08, cdt)
    const scrollT = THREE.MathUtils.clamp(frameRef.current / (M * FRAMES_PER_NODE), 0, 1)
    const tx = -pointerRef.current.x * 0.36 - scrollT * 0.34
    const ty = -pointerRef.current.y * 0.18 + scrollT * 0.13
    cur.current.x += (tx - cur.current.x) * ease
    cur.current.y += (ty - cur.current.y) * ease
    m.position.set(2.25 + cur.current.x, 1.75 + cur.current.y, -5.2)
  })
  return (
    <mesh ref={meshRef} position={[2.25, 1.75, -5.2]} rotation={[0, -0.14, 0]} renderOrder={-1}>
      <planeGeometry args={[5.8, 6.88]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={0.78}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

// 聚焦锚点（glb 内 focus-* 空对象），顺序对应履历节点；名单是唯一真源，见 data/focusPoints.ts
const POINTS = FOCUS_POINTS as readonly string[]
const M = POINTS.length // 时间轴节点数（= 履历条数），从名单推导，不写死
const RESUME_FRAMES = M * FRAMES_PER_NODE // 履历区帧数：每节点 FRAMES_PER_NODE 帧（节点 k → 第 k·50 帧）
const WORKS_ENTRANCE = 50 // 作品区"入场"（画廊屏幕从底部滑入覆盖）占的帧数
const FPS = 24 // 所有 clip @24fps 共享时间轴；相机动画总帧数运行时从 CameraAction clip 读（见 totalFrames）
const NODE_LINE = 0.3 // 节点"终点"参考线：条目顶部到达视口该高度(从上 30%)时锁定为该节点

// 所有光源（HDRI 环境 + 半球 + 主/补/轮廓方向光）
function Lights() {
  const c = {
    envIntensity: 0.85,
    hemiIntensity: 1.15,
    hemiSky: '#ffffff',
    hemiGround: '#404040',
    keyIntensity: 2.35,
    keyColor: '#ffd9c6',
    keyPos: [5, 8, 5] as [number, number, number],
    fillIntensity: 2.25,
    fillColor: '#9fc6ff',
    fillPos: [-5, 4, -4] as [number, number, number],
    rimIntensity: 1.75,
    rimColor: '#cfe4ff',
    rimPos: [2.8, 3.6, -5.8] as [number, number, number],
  }

  return (
    <>
      <Env
        intensity={c.envIntensity}
        rotationX={0}
        rotationY={225}
        rotationZ={0}
        asBackground={true}
        bgIntensity={0.9}
        bgBlur={0}
      />
      <hemisphereLight args={[c.hemiSky, c.hemiGround, c.hemiIntensity]} />
      <directionalLight
        position={c.keyPos}
        intensity={c.keyIntensity}
        color={c.keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={c.fillPos} intensity={c.fillIntensity} color={c.fillColor} />
      <directionalLight position={c.rimPos} intensity={c.rimIntensity} color={c.rimColor} />
    </>
  )
}

// me.glb：模型 + glb 自带相机动画（滚动分 5 段擦除）+ 自动对焦 + 眼睛跟随
function Man2({
  focusRef,
  frameRef,
  dofBokehRef,
  dofRangeRef,
  pointerRef,
}: {
  focusRef: MutableRefObject<THREE.Vector3>
  frameRef: MutableRefObject<number>
  dofBokehRef: MutableRefObject<number>
  dofRangeRef: MutableRefObject<number>
  pointerRef: MutableRefObject<{ x: number; y: number }>
}) {
  const posX = 0
  const posY = 0.4
  const posZ = -0.7
  const scale = 2.25
  const rotationY = 0

  // mobilePullback：移动端相机沿「焦点→相机」方向拉远的倍率（1 = 不变，1.2 = 远 20%）
  // mobileTimelineShift：移动端「时间轴阶段」相机水平位移，单位=视距占比（正=左移，负=右移，0=关）
  const cam = {
    damping: 0.1,
    dwell: 0.35,
    parallax: 4,
    parallaxEase: 0.1,
    mobilePullback: 1.04,
    mobileHeroLiftY: 0.078,
    mobileTimelineShift: 0.14,
  }

  const idle = {
    bobAmp: 0.009,
    scaleAmp: 0.003,
    freq: 1.45,
    headYawDeg: 1.6,
    headPitchDeg: 0.9,
    driftYawDeg: 0.72,
    driftPitchDeg: 0.42,
    driftRollDeg: 0.35,
  }

  const eye = {
    enabled: true,
    gain: 3,
    maxYaw: 15,
    maxPitch: 8,
    invertX: false,
    invertY: false,
    smooth: 0.44,
    crossEye: 45,
    crossRadius: 0.25,
  }

  const get = useThree((s) => s.get)
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/me.glb`)

  // 克隆模型；收集眼睛对象、聚焦锚点对象、glb 自带相机、各锚点景深开关
  const { model, eyes, points, startPoint, glbCam, focusNode, dof, glareUniforms, glareAnchor } = useMemo(() => {
    const clone = scene.clone(true)
    const eyes: any[] = []
    const pmap: Record<string, any> = {}
    let startPoint: any = null
    let glbCam: any = null
    let focusNode: any = null
    let raybanFrame: any = null
    clone.traverse((o: any) => {
      if (o.isMesh) {
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        const isSticker =
          /sticker/i.test(o.name) ||
          mats.some((m: any) => m && (/sticker/i.test(m.name) || m.transparent || m.alphaTest > 0))
        o.castShadow = !isSticker
        o.receiveShadow = true
        if (o.name === 'rayban_frame') raybanFrame = o
      }
      if (o.isCamera) glbCam = o
      // 首页锚点：兼容旧名 focus-start 与 intro3d 统一命名 focus-0
      if (o.name === 'focus-start' || o.name === 'focus-0') startPoint = o
      if (o.name === 'focus-works') focusNode = o
      if (POINTS.includes(o.name)) pmap[o.name] = o
      if (/eye/i.test(o.name)) {
        // 平滑着色：重算平滑顶点法线 + 关闭 flatShading
        if (o.isMesh) {
          o.geometry.computeVertexNormals()
          const mats = Array.isArray(o.material) ? o.material : [o.material]
          mats.forEach((m: any) => {
            m.flatShading = false
            m.needsUpdate = true
          })
        }
        eyes.push({ obj: o, base: o.quaternion.clone(), x: o.position.x })
      }
    })
    // 按本地 x 定左右：最左眼 sx=-1、最右眼 sx=+1，用于斗鸡眼内转方向
    if (eyes.length > 1) {
      const xs = eyes.map((e) => e.x)
      const min = Math.min(...xs)
      const max = Math.max(...xs)
      const mid = (min + max) / 2
      eyes.forEach((e) => {
        e.sx = e.x < mid ? -1 : 1
      })
    } else {
      eyes.forEach((e) => (e.sx = 0))
    }
    const pts = POINTS.map((n) => pmap[n] || null)
    // 作品区锚点：优先 focus-works（旧 glb）；缺省（intro3d 统一命名不导）则复用末时间轴节点 focus-M。
    const works = focusNode || pts[pts.length - 1] || null
    // 首页锚点：focus-start / focus-0；都没有则回退首个时间轴节点。
    const start = startPoint || pts[0] || null
    // 逐锚点景深参数（intro3d 导出写入 userData/extras）：dofBokeh 虚化强度、dofFocusRange 清晰范围、
    // dofEnabled 开关（关→有效 bokeh 记 0）。has=false（老 glb 无这些字段）→ Post2 走原全局帧混合，行为不变。
    const ud = (o: any): any => o?.userData ?? {}
    const hasDofParams = [...pts, start, works].some((o) => ud(o).dofBokeh !== undefined)
    const effBokeh = (o: any): number => (ud(o).dofEnabled === false ? 0 : (ud(o).dofBokeh ?? 0))
    const effRange = (o: any): number => ud(o).dofFocusRange ?? 0
    // Attach faint rounded Wayfarer AR glare planes inside the empty lens openings (castShadow=false, depthWrite=false)
    const glareUniforms = {
      uShift: { value: new THREE.Vector2(0, 0) },
      uStrength: { value: 0.22 },
    }
    let glareAnchor: THREE.Object3D | null = null
    if (raybanFrame) {
      const glareMat = new THREE.ShaderMaterial({
        uniforms: glareUniforms,
        vertexShader: AR_GLARE_VERT,
        fragmentShader: AR_GLARE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
      const lensGeo = new THREE.PlaneGeometry(0.168, 0.138)
      const lensGroup = new THREE.Group()
      lensGroup.name = 'ar_lens_glare'
      for (const side of [-1, 1]) {
        const m = new THREE.Mesh(lensGeo, glareMat)
        m.position.set(side * 0.122, 0.004, 0.274)
        m.rotation.set(0, side * -0.1, 0)
        m.castShadow = false
        m.receiveShadow = false
        m.renderOrder = 2
        lensGroup.add(m)
      }
      raybanFrame.add(lensGroup)
      glareAnchor = lensGroup
    }

    return {
      model: clone,
      eyes,
      points: pts,
      startPoint: start,
      glbCam,
      focusNode: works,
      dof: {
        has: hasDofParams,
        bokeh: pts.map(effBokeh),
        range: pts.map(effRange),
        startBokeh: effBokeh(start),
        startRange: effRange(start),
        worksBokeh: effBokeh(works),
        worksRange: effRange(works),
      },
      glareUniforms,
      glareAnchor,
    }
  }, [scene])

  // 相机动画总帧数：从 CameraAction clip 读（回退到最长 clip / 默认履历+入场+横移），不写死。
  // 作品区帧段 = [RESUME_FRAMES, totalFrames]，长度随 glb 而定（当前 me.glb 为 100 帧）。
  const totalFrames = useMemo(() => {
    const clips: any[] = animations || []
    const cam = clips.find((c: any) => c.name === 'CameraAction')
    const clip = cam || (clips.length ? clips.reduce((a, b) => (b.duration > a.duration ? b : a)) : null)
    return clip ? Math.round(clip.duration * FPS) : RESUME_FRAMES + 2 * WORKS_ENTRANCE
  }, [animations])

  // 动画混合器：把全部 clip（manAction + CameraAction）都挂上，逐帧设 time + update(0) 擦除
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model])
  const actions = useRef<any[]>([])
  useEffect(() => {
    if (!animations || animations.length === 0) return
    mixer.stopAllAction()
    actions.current = animations.map((clip) => {
      const a = mixer.clipAction(clip)
      a.play()
      a.paused = true
      return { action: a, duration: clip.duration }
    })
    return () => {
      mixer.stopAllAction()
      actions.current = []
    }
  }, [mixer, animations])

  // 不切换激活相机（避免后处理 CoC 缓存旧相机 near/far 导致整体糊）。
  // 改为每帧把 glb 相机的世界变换 + fov 拷到默认相机上。

  // window 级鼠标输入（smouse 为缓动后的值）
  const mouse = useRef({ x: 0, y: 0 })
  const smouse = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // 移动端 / 触屏（< 768px 或 coarse 指针）：关闭鼠标跟随并应用移动端拉远与偏移
  const isMobile = useRef(
    typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches === true ||
        window.innerWidth < 768)
  )
  const hasFinePointer = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches === true
  )
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
  useEffect(() => {
    const rmq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const fpq = window.matchMedia?.('(pointer: fine)')
    const onResize = () => {
      isMobile.current =
        window.matchMedia?.('(pointer: coarse)').matches === true || window.innerWidth < 768
      hasFinePointer.current = fpq?.matches === true
      prefersReducedMotion.current = rmq?.matches === true
    }
    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion.current = e.matches
    }
    window.addEventListener('resize', onResize)
    rmq?.addEventListener?.('change', onMotionChange)
    return () => {
      window.removeEventListener('resize', onResize)
      rmq?.removeEventListener?.('change', onMotionChange)
    }
  }, [])
  const breathGroupRef = useRef<THREE.Group>(null)
  const breathTime = useRef(0)

  // 履历锚点 DOM 元素（决定当前播放到第几段）
  const anchorEls = useRef<any>(null)
  // 作品区画廊 DOM 元素（决定作品入场 / 横移阶段的帧）
  const galleryEl = useRef<any>(null)

  // 复用对象，避免每帧分配
  const frameSmooth = useRef(0)
  const posA = useRef(new THREE.Vector3())
  const posB = useRef(new THREE.Vector3())

  const tmpEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const tmpQuat = useRef(new THREE.Quaternion())
  const desiredQuat = useRef(new THREE.Quaternion())
  const tmpVec = useRef(new THREE.Vector3())

  // 拷贝 glb 相机世界变换用
  const camPos = useRef(new THREE.Vector3())
  const camQuat = useRef(new THREE.Quaternion())
  const camScl = useRef(new THREE.Vector3())
  const paraEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const paraQuat = useRef(new THREE.Quaternion())

  useFrame((_, dt) => {
    const a = 1 - Math.pow(cam.damping, dt)

    // 1) 由履历锚点（文档坐标）算连续索引 s：
    //    顶部 s≈-1，focus-1 居中 s=0 … focus-5=4
    if (!anchorEls.current) {
      anchorEls.current = POINTS.map((n) => document.querySelector(`[data-point="${n}"]`))
    }
    const els = anchorEls.current
    // 节点停顿：对每段滚动做停顿重映射——靠近某节点的一段滚动里 s 保持不变（停顿），
    // 段中部快速过渡到下一节点。只改"滚动→s"的节奏，glb 动画仍是 s 的线性函数。
    const d = THREE.MathUtils.clamp(cam.dwell, 0, 0.49)
    const dwell = (t: number) => {
      if (d <= 0) return t
      if (t < d) return 0
      if (t > 1 - d) return 1
      return THREE.MathUtils.smoothstep((t - d) / (1 - 2 * d), 0, 1)
    }
    let sTarget = THREE.MathUtils.clamp(frameSmooth.current / FRAMES_PER_NODE - 1, -1, M - 1)
    if (els && els.length === M && els.every(Boolean)) {
      // 参考线在视口 NODE_LINE 高度；锚点用条目顶部（文字位置，不含底部大 padding）
      const refLine = window.scrollY + window.innerHeight * NODE_LINE
      const tops = els.map((el: any) => el.getBoundingClientRect().top + window.scrollY)
      if (refLine <= tops[0]) {
        // 顶部 → sysu 的渐入段：scrollY=0 时 s=-1（第 0 帧），sysu 到达参考线时 s=0
        const heroScroll = Math.max(1, tops[0] - window.innerHeight * NODE_LINE)
        sTarget = -1 + dwell(THREE.MathUtils.clamp(window.scrollY / heroScroll, 0, 1))
      } else if (refLine >= tops[M - 1]) {
        sTarget = M - 1
      } else {
        for (let i = 0; i < M - 1; i++) {
          if (refLine <= tops[i + 1]) {
            const t = (refLine - tops[i]) / Math.max(1, tops[i + 1] - tops[i])
            sTarget = i + dwell(t)
            break
          }
        }
      }
    }
    // 2) 帧驱动：先算"目标帧"（履历/作品统一，交界处两侧都是 RESUME_FRAMES → 连续），
    //    再对最终帧做一次缓动——避免之前"平滑 s + 直读 rectTop"两路径不一致导致的瞬跳。
    //    履历区 0–RESUME_FRAMES（节点 i→(i+1)·50）；作品区 = 入场（屏幕滑入）+ 首板块横移，直到末帧
    let frameTarget = THREE.MathUtils.clamp((sTarget + 1) * FRAMES_PER_NODE, 0, RESUME_FRAMES)
    let inWorks = false
    if (!galleryEl.current) galleryEl.current = document.querySelector('.wk-gallery')
    if (galleryEl.current) {
      const ih = window.innerHeight
      const rectTop = galleryEl.current.getBoundingClientRect().top
      const range = Math.max(0, galleryEl.current.offsetHeight - ih)
      if (rectTop < ih) {
        inWorks = true
        // 入场段结束帧（作品屏幕完全覆盖时）：履历末尾 + 入场帧数，钳到总帧
        const entranceEnd = Math.min(RESUME_FRAMES + WORKS_ENTRANCE, totalFrames)
        if (rectTop > 0) {
          // 作品屏幕从底部(rectTop=ih)滑到完全覆盖(rectTop=0)：入场帧段
          const pA = THREE.MathUtils.clamp(1 - rectTop / ih, 0, 1)
          frameTarget = RESUME_FRAMES + (entranceEnd - RESUME_FRAMES) * pA
        } else {
          // 已钉住，首板块水平移入（前一整屏 100vw 横移）：入场结束 → 末帧，之后定格末帧
          // 竖滚与横移 1:1（px）；横移 100vw = innerWidth px
          const scrolled = THREE.MathUtils.clamp(-rectTop, 0, range)
          const pB = THREE.MathUtils.clamp(scrolled / window.innerWidth, 0, 1)
          frameTarget = entranceEnd + (totalFrames - entranceEnd) * pB
        }
      }
    }
    // 缓动程度随目标帧过渡：≤RESUME_FRAMES 正常平滑；入场段渐关；入场后 a=1（直接跟手、无 smooth）
    const smoothOff = THREE.MathUtils.smoothstep(frameTarget, RESUME_FRAMES, RESUME_FRAMES + WORKS_ENTRANCE)
    const aEff = THREE.MathUtils.lerp(a, 1, smoothOff)
    frameSmooth.current += (frameTarget - frameSmooth.current) * aEff
    const frame = frameSmooth.current
    // 所有 clip 共享时间轴：time = frame/FPS，各自钳到自身时长
    // （较短的 clip 播完后保持末帧，相机 clip CameraAction 走满 totalFrames）
    if (actions.current.length) {
      const t = frame / FPS
      for (const { action: act, duration } of actions.current) {
        act.time = Math.min(t, duration)
      }
      mixer.update(0)
    }
    if (frameRef) frameRef.current = frame

    // 履历段用于对焦的连续索引：由平滑后的帧反推，确保对焦与镜头同步
    const s = THREE.MathUtils.clamp(frame / FRAMES_PER_NODE - 1, -1, M - 1)

    // 3) 自动对焦：作品区跟随 glb focus-works 空对象；履历区按 focus 锚点插值
    //    （在 mixer.update 之后取世界坐标，保证与当前帧一致）
    if (focusRef) {
      if (inWorks && focusNode) {
        focusNode.getWorldPosition(focusRef.current)
      } else if (s < 0 && startPoint && points[0]) {
        startPoint.getWorldPosition(posA.current)
        points[0].getWorldPosition(posB.current)
        focusRef.current.lerpVectors(posA.current, posB.current, THREE.MathUtils.clamp(s + 1, 0, 1))
      } else {
        const sc = THREE.MathUtils.clamp(s, 0, M - 1)
        const iA = Math.floor(sc)
        const iB = Math.min(iA + 1, M - 1)
        const f = sc - iA
        if (points[iA] && points[iB]) {
          points[iA].getWorldPosition(posA.current)
          points[iB].getWorldPosition(posB.current)
          focusRef.current.lerpVectors(posA.current, posB.current, f)
        }
      }
    }

    // 3b) 景深：glb 带逐锚点参数（intro3d 导出）时，沿当前连续索引在相邻锚点间插值 bokeh/focusRange，
    //     写入 refs 供 Post2 直接采用（忠实还原 intro3d）；无参数（老 glb）则写哨兵 -1 → Post2 走原全局帧混合。
    if (dofBokehRef && dofRangeRef) {
      if (!dof.has) {
        dofBokehRef.current = -1
      } else {
        const sample = (arr: number[], sv: number, wv: number): number => {
          if (inWorks) return wv
          if (s < 0) return THREE.MathUtils.lerp(sv, arr[0] ?? sv, THREE.MathUtils.clamp(s + 1, 0, 1))
          const sc = THREE.MathUtils.clamp(s, 0, M - 1)
          const iA = Math.floor(sc)
          const iB = Math.min(iA + 1, M - 1)
          return THREE.MathUtils.lerp(arr[iA] ?? 0, arr[iB] ?? 0, sc - iA)
        }
        dofBokehRef.current = sample(dof.bokeh, dof.startBokeh, dof.worksBokeh)
        // focusRange 按模型 group 缩放折算到世界单位（scene 被放大 scale 倍，清晰范围需同比放大才与 intro3d 观感一致）。
        dofRangeRef.current = sample(dof.range, dof.startRange, dof.worksRange) * scale
      }
    }

    // 2b) 拷贝 glb 相机世界变换到默认相机，并绕焦点做轨道式鼠标视差（焦点屏幕位置不变）
    const camera: any = get().camera
    if (glbCam && camera.isPerspectiveCamera) {
      glbCam.updateWorldMatrix(true, false)
      glbCam.matrixWorld.decompose(camPos.current, camQuat.current, camScl.current)
      // 鼠标缓动：仅在桌面精细指针且未开启 reduced motion 时启用视差与微幅呼吸
      const cdt = Math.min(dt, 0.05)
      const allowMotion = !prefersReducedMotion.current
      const allowParallax = allowMotion && hasFinePointer.current && !isMobile.current
      const me = 1 - Math.pow(cam.parallaxEase, cdt)
      const tx = allowParallax ? mouse.current.x : 0
      const ty = allowParallax ? mouse.current.y : 0
      smouse.current.x += (tx - smouse.current.x) * me
      smouse.current.y += (ty - smouse.current.y) * me
      pointerRef.current.x = smouse.current.x
      pointerRef.current.y = smouse.current.y

      // 呼吸微动 + 极轻微慢速姿态漂移 (~0.4-0.9°) + 轻量桌面头部跟随（随滚动/操作自然减弱）
      if (breathGroupRef.current) {
        if (allowMotion) {
          breathTime.current += cdt
          const tIdle = breathTime.current
          const b = Math.sin(tIdle * idle.freq)
          breathGroupRef.current.position.y = posY + b * idle.bobAmp
          const bs = scale * (1 + b * idle.scaleAmp)
          breathGroupRef.current.scale.setScalar(bs)
          const inputMag = Math.min(1, Math.hypot(smouse.current.x, smouse.current.y))
          const driftDamp = (1 - smoothOff) * (1 - 0.55 * inputMag)
          const driftYaw = Math.sin(tIdle * 0.43 + 0.7) * THREE.MathUtils.degToRad(idle.driftYawDeg) * driftDamp
          const driftPitch = Math.sin(tIdle * 0.31 + 1.9) * THREE.MathUtils.degToRad(idle.driftPitchDeg) * driftDamp
          const driftRoll = Math.sin(tIdle * 0.27) * THREE.MathUtils.degToRad(idle.driftRollDeg) * driftDamp
          const headWeight = allowParallax ? 1 - smoothOff : 0
          breathGroupRef.current.rotation.set(
            driftPitch - smouse.current.y * THREE.MathUtils.degToRad(idle.headPitchDeg) * headWeight,
            (rotationY * Math.PI) / 180 +
              driftYaw +
              smouse.current.x * THREE.MathUtils.degToRad(idle.headYawDeg) * headWeight,
            driftRoll
          )
        } else {
          breathGroupRef.current.position.y = posY
          breathGroupRef.current.scale.setScalar(scale)
          breathGroupRef.current.rotation.set(0, (rotationY * Math.PI) / 180, 0)
        }
      }

      // Sweep faint diagonal AR glare across the glasses lenses based on pointer + camera angle
      if (glareAnchor) {
        const camAz = Math.atan2(camPos.current.x, Math.max(0.1, camPos.current.z))
        const camEl = Math.atan2(camPos.current.y - focusRef.current.y, Math.max(0.5, Math.hypot(camPos.current.x, camPos.current.z)))
        glareUniforms.uShift.value.set(
          THREE.MathUtils.clamp(smouse.current.x * 0.75 + camAz * 0.9, -1.6, 1.6),
          THREE.MathUtils.clamp(smouse.current.y * 0.65 + camEl * 0.7, -1.2, 1.2)
        )
      }

      const ax = THREE.MathUtils.degToRad(cam.parallax)
      paraEuler.current.set(-smouse.current.y * ax, -smouse.current.x * ax, 0)
      paraQuat.current.setFromEuler(paraEuler.current)
      // 绕焦点旋转相机位置 + 同步旋转朝向 → 焦点不动，仅四周产生视差
      tmpVec.current
        .copy(camPos.current)
        .sub(focusRef.current)
        .applyQuaternion(paraQuat.current)
      // 移动端沿「焦点→相机」方向整体拉远：焦点屏幕位置不变，主体更小、留白更多
      if (isMobile.current) tmpVec.current.multiplyScalar(cam.mobilePullback)
      tmpVec.current.add(focusRef.current)
      camera.position.copy(tmpVec.current)
      camera.quaternion.multiplyQuaternions(paraQuat.current, camQuat.current)
      // 移动端 Hero 阶段将相机微抬，使半身像自然落至视口底部接地，不悬空。
      if (isMobile.current && cam.mobileHeroLiftY !== 0) {
        const heroWeight = 1 - THREE.MathUtils.smoothstep(s, -0.7, 0.2)
        if (heroWeight > 0) {
          const dist = camera.position.distanceTo(focusRef.current)
          camera.translateY(dist * cam.mobileHeroLiftY * heroWeight)
        }
      }
      // 移动端「时间轴阶段」把镜头整体左移，让主体从满宽文字后错开。
      // 权重：从 Hero 渐入(s: -0.8→0.3)、进入作品区随 smoothOff 渐出 → 无跳变。
      if (isMobile.current && cam.mobileTimelineShift !== 0) {
        const tlWeight = THREE.MathUtils.smoothstep(s, -0.8, 0.3) * (1 - smoothOff)
        if (tlWeight > 0) {
          // translateX 沿局部 +X（屏幕右）；取负 → 相机左移
          const dist = camera.position.distanceTo(focusRef.current)
          camera.translateX(-dist * cam.mobileTimelineShift * tlWeight)
        }
      }
      if (camera.fov !== glbCam.fov) {
        camera.fov = glbCam.fov
        camera.updateProjectionMatrix()
      }
    }

    // 4) 眼睛跟随（用当前激活相机做屏幕投影）；移动端 / 触屏则跳过
    if (!eye.enabled || eyes.length === 0 || isMobile.current) return
    const sx = eye.invertX ? -1 : 1
    const sy = eye.invertY ? -1 : 1

    let ax = 0
    let ay = 0
    for (const e of eyes) {
      e.obj.getWorldPosition(tmpVec.current).project(camera)
      ax += tmpVec.current.x
      ay += tmpVec.current.y
    }
    ax /= eyes.length
    ay /= eyes.length

    const mx = mouse.current.x - ax
    const my = mouse.current.y - ay
    const yawBase = sx * mx * THREE.MathUtils.degToRad(eye.maxYaw) * eye.gain
    const pitch = sy * -my * THREE.MathUtils.degToRad(eye.maxPitch) * eye.gain

    const dist = Math.hypot(mx, my)
    const convWeight = THREE.MathUtils.clamp(1 - dist / eye.crossRadius, 0, 1)
    const convRad = THREE.MathUtils.degToRad(eye.crossEye) * convWeight

    for (const e of eyes) {
      const yaw = yawBase - e.sx * convRad
      tmpEuler.current.set(pitch, yaw, 0)
      tmpQuat.current.setFromEuler(tmpEuler.current)
      desiredQuat.current.copy(tmpQuat.current).multiply(e.base)
      e.obj.quaternion.slerp(desiredQuat.current, eye.smooth)
    }
  })

  return (
    <group
      ref={breathGroupRef}
      position={[posX, posY, posZ]}
      rotation={[0, (rotationY * Math.PI) / 180, 0]}
      scale={scale}
    >
      <primitive object={model} />
    </group>
  )
}

// 后处理：DepthOfField → Bloom → SMAA。
// DoF 焦点逐帧跟随 focusRef（自动对焦）；30–220 帧间收紧清晰范围、加大虚化。
function Post2({
  focusRef,
  frameRef,
  dofBokehRef,
  dofRangeRef,
}: {
  focusRef: MutableRefObject<THREE.Vector3>
  frameRef: MutableRefObject<number>
  dofBokehRef: MutableRefObject<number>
  dofRangeRef: MutableRefObject<number>
}) {
  const post = {
    bloomIntensity: 0.6,
    bloomThreshold: 0.82,
    dof: true,
    startBokeh: 4.8,
    startRange: 6.5,
    focusBokeh: 6.8,
    focusRange: 1.65,
    startBlendFrame: 48,
    endBlendFrame: RESUME_FRAMES - 50, // 末节点附近回到"起始帧"景深档（原 250−50=200）
  }

  const dofRef = useRef<any>(null)
  useFrame(() => {
    const e = dofRef.current
    if (!e) return
    if (e.target && focusRef) e.target.copy(focusRef.current)
    // 权重 w=1 用"开始帧档"，w=0 用"聚焦点档"。
    // 开头(f→0)和末节点(f→RESUME_FRAMES)都取开始帧档；中间各节点取聚焦点档。
    const f = frameRef ? frameRef.current : 0
    const wStart = 1 - THREE.MathUtils.smoothstep(f, 0, post.startBlendFrame)
    const wEnd = THREE.MathUtils.smoothstep(f, post.endBlendFrame, RESUME_FRAMES)
    const w = Math.max(wStart, wEnd)
    if (dofBokehRef && dofBokehRef.current >= 0) {
      // glb 自带逐锚点景深参数（intro3d 导出）：直接采用，忠实还原 intro3d 的虚化强度/清晰范围（bokeh=0 即该点关景深）。
      e.bokehScale = dofBokehRef.current
      if (e.cocMaterial) e.cocMaterial.focusRange = Math.max(1e-4, dofRangeRef ? dofRangeRef.current : post.focusRange)
    } else {
      // 老 glb（无逐锚点参数）：沿用原全局帧混合档位。
      e.bokehScale = THREE.MathUtils.lerp(post.focusBokeh, post.startBokeh, w)
      if (e.cocMaterial) e.cocMaterial.focusRange = THREE.MathUtils.lerp(post.focusRange, post.startRange, w)
    }
  })

  return (
    <EffectComposer multisampling={0} stencilBuffer={false} depthBuffer>
      {(post.dof ? (
        <DepthOfField
          ref={dofRef}
          target={[0, 1.3, 0]}
          worldFocusRange={post.focusRange}
          bokehScale={post.focusBokeh}
          height={480}
        />
      ) : null) as any}
      <Bloom
        mipmapBlur
        intensity={post.bloomIntensity}
        luminanceThreshold={post.bloomThreshold}
        luminanceSmoothing={0.3}
      />
      <SMAA />
    </EffectComposer>
  )
}

// 场景根组件：展示 me.glb（相机由 glb 动画 + 滚动驱动）
export default function Scene() {
  const focusRef = useRef(new THREE.Vector3(0, 1.3, 0))
  const frameRef = useRef(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  // 逐锚点景深（intro3d 导出的 glb 携带）：Man2 每帧写、Post2 读。dofBokeh=-1 表示无参数 → Post2 走旧全局混合。
  const dofBokehRef = useRef(-1)
  const dofRangeRef = useRef(0.15)
  return (
    <>
      <Suspense fallback={null}>
        <Lights />
        <WhiteCoatBackdrop pointerRef={pointerRef} frameRef={frameRef} />
        <Man2
          focusRef={focusRef}
          frameRef={frameRef}
          dofBokehRef={dofBokehRef}
          dofRangeRef={dofRangeRef}
          pointerRef={pointerRef}
        />
      </Suspense>

      <Post2 focusRef={focusRef} frameRef={frameRef} dofBokehRef={dofBokehRef} dofRangeRef={dofRangeRef} />
    </>
  )
}

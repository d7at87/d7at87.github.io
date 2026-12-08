import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMediaURL } from '../cms/media'

type Fit = 'cover' | 'contain'
type Phase = 'closed' | 'prep' | 'open' | 'closing'

interface Props {
  /** مراجع الصور (media:… أو روابط مباشرة) */
  images: string[]
  /** عنوان صغير فوق المكدس — يمكن إخفاؤه */
  title?: string
  /** شرح تحت العنوان (اختياري) */
  subtitle?: string
  /** contain = الصورة كاملة داخل البطاقة، cover = ملء البطاقة */
  fit?: Fit
  /** إظهار رأس المعرض (العنوان وعدد الصور) */
  head?: boolean
  className?: string
}

const CARD_W = 128
const CARD_H = 160
const OPEN_W = 192
const OPEN_H = 240
const OPEN_DUR = 620
const CLOSE_DUR = 420
const SPREAD = 1.42
const ROTATION = 1

const SLOTS: Record<string, { cx: number; cy: number; rot: number; dx: number; dy: number; drot: number; z: number }> = {
  '0': { cx: 28, cy: 18, rot: 0, dx: 0, dy: 10, drot: 3, z: 3 },
  '-1': { cx: -6, cy: 14, rot: -6, dx: -8, dy: -4, drot: -4, z: 2 },
  '1': { cx: 62, cy: 14, rot: 6, dx: 8, dy: -4, drot: 4, z: 2 },
  l: { cx: -40, cy: 14, rot: -10, dx: 0, dy: 0, drot: 0, z: 0 },
  r: { cx: 96, cy: 14, rot: 10, dx: 0, dy: 0, drot: 0, z: 0 },
}

function slotFor(k: number) {
  const out = Math.abs(k) > 1
  const s = SLOTS[out ? (k < 0 ? 'l' : 'r') : String(k)]
  return { ...s, out }
}

function CardImage({ refId, alt, fit }: { refId: string; alt: string; fit: Fit }) {
  const url = useMediaURL(refId)
  if (!url) return <span className="tg-skeleton" aria-hidden="true" />
  return <img src={url} alt={alt} draggable={false} className={`tg-img${fit === 'contain' ? ' is-contain' : ''}`} />
}

/* ------------------------------------------------------------------ */
/* Tilt opening — canvas bend (ported from the transitions.dev recipe) */
/* ------------------------------------------------------------------ */

const NZ = 64
const nzR = new Float32Array(NZ * NZ)
const nzG = new Float32Array(NZ * NZ)
;(function seedNoise() {
  let s = 11
  for (let i = 0; i < NZ * NZ; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    nzR[i] = s / 2147483648 - 1
    s = (s * 1664525 + 1013904223) >>> 0
    nzG[i] = s / 2147483648 - 1
  }
})()

function grid(g: Float32Array, x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let fx = x - xi
  let fy = y - yi
  fx = fx * fx * (3 - 2 * fx)
  fy = fy * fy * (3 - 2 * fy)
  const x0 = ((xi % NZ) + NZ) % NZ
  const x1 = (x0 + 1) % NZ
  const y0 = ((yi % NZ) + NZ) % NZ
  const y1 = (y0 + 1) % NZ
  const top = g[y0 * NZ + x0] + (g[y0 * NZ + x1] - g[y0 * NZ + x0]) * fx
  const bot = g[y1 * NZ + x0] + (g[y1 * NZ + x1] - g[y1 * NZ + x0]) * fx
  return top + (bot - top) * fy
}

function noise(g: Float32Array, px: number, py: number) {
  return (grid(g, px / 110, py / 70) + 0.5 * grid(g, px / 55 + 37.7, py / 35 + 11.3)) / 1.5
}

function readNum(name: string, fallback: number): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!raw) return fallback
  if (raw.slice(-2) === 'ms') return parseFloat(raw)
  if (raw.slice(-1) === 's') return parseFloat(raw) * 1000
  const v = parseFloat(raw)
  return Number.isFinite(v) ? v : fallback
}

function readStr(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function makeBendEase(raw: string): (x: number) => number {
  const kw: Record<string, number[]> = {
    linear: [0, 0, 1, 1],
    ease: [0.25, 0.1, 0.25, 1],
    'ease-in': [0.42, 0, 1, 1],
    'ease-out': [0, 0, 0.58, 1],
    'ease-in-out': [0.42, 0, 0.58, 1],
  }
  let c = kw[(raw || '').trim()]
  if (!c) {
    const m = (raw || '').match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/)
    if (m) c = [+m[1], +m[2], +m[3], +m[4]]
  }
  if (!c) c = kw.ease
  const x1 = c[0]
  const y1 = c[1]
  const x2 = c[2]
  const y2 = c[3]
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t
  const dxf = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  const sy = (t: number) => ((ay * t + by) * t + cy) * t
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const e = sx(t) - x
      if (Math.abs(e) < 1e-4) break
      const d = dxf(t)
      if (Math.abs(d) < 1e-6) break
      t -= e / d
    }
    return sy(t)
  }
}

function runBend(
  card: HTMLButtonElement,
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  sign: number,
  flightMs: number,
  fit: Fit,
): () => void {
  const noop = () => {}
  if (!img.naturalWidth || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return noop
  const cctx = canvas.getContext('2d')
  if (!cctx) return noop
  const strength = readNum('--tg-bend', 28)
  if (!strength) return noop
  const explicit = readNum('--tg-bend-dur', 300)
  const durMs = explicit > 0 ? explicit : flightMs
  if (durMs <= 0) return noop
  const ease = makeBendEase(readStr('--tg-bend-ease'))
  const flightEase = makeBendEase(readStr(sign > 0 ? '--tg-open-ease' : '--tg-close-ease'))
  const rFrom = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0
  const rTo = sign > 0 ? 16 : 24
  const surface = getComputedStyle(card).backgroundColor || '#fff'

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = card.offsetWidth
  const ch = card.offsetHeight
  if (cw < 2 || ch < 2) return noop
  const sw = Math.max(2, Math.round(cw * dpr))
  const sh = Math.max(2, Math.round(ch * dpr))
  const pad = Math.ceil(Math.abs(strength) * 0.32) + 4
  const padDev = Math.round(pad * dpr)
  canvas.style.left = `${-pad}px`
  canvas.style.top = `${-pad}px`
  canvas.style.width = `${cw + pad * 2}px`
  canvas.style.height = `${ch + pad * 2}px`
  canvas.width = sw + padDev * 2
  canvas.height = sh + padDev * 2

  const sc = document.createElement('canvas')
  sc.width = sw
  sc.height = sh
  const scx = sc.getContext('2d')
  if (!scx) return noop
  scx.fillStyle = surface === 'rgba(0, 0, 0, 0)' ? '#ffffff' : surface
  scx.fillRect(0, 0, sw, sh)
  const nw = img.naturalWidth
  const nh = img.naturalHeight
  try {
    if (fit === 'contain') {
      const padPx = 14 * dpr
      const availW = Math.max(1, sw - padPx * 2)
      const availH = Math.max(1, sh - padPx * 2)
      const k = Math.min(availW / nw, availH / nh)
      const dw = nw * k
      const dh = nh * k
      scx.drawImage(img, (sw - dw) / 2, (sh - dh) / 2, dw, dh)
    } else {
      const k = Math.max(sw / nw, sh / nh)
      const dw = nw * k
      const dh = nh * k
      scx.drawImage(img, (sw - dw) / 2, (sh - dh) / 2, dw, dh)
    }
  } catch {
    return noop
  }

  let snapData: Uint8ClampedArray
  try {
    snapData = scx.getImageData(0, 0, sw, sh).data
  } catch {
    return noop
  }

  const outData = cctx.createImageData(canvas.width, canvas.height)
  const LAT = 8
  const latW = Math.ceil(canvas.width / LAT) + 2
  const latH = Math.ceil(canvas.height / LAT) + 2
  const latFX = new Float32Array(latW * latH)
  const latFY = new Float32Array(latW * latH)
  for (let ly = 0; ly < latH; ly++) {
    const py = (ly * LAT - padDev) / dpr
    for (let lx = 0; lx < latW; lx++) {
      const px = (lx * LAT - padDev) / dpr
      const q = (2 * px - cw) / (1.4 * cw)
      const li = ly * latW + lx
      latFX[li] = 0.0016 + 0.09 * noise(nzR, px, py)
      latFY[li] = 0.4116 * (1 - q * q) - 0.41 + 0.09 * noise(nzG, px, py)
    }
  }

  const renderBend = (s: number, rCss: number) => {
    const rr = rCss * dpr
    const W = canvas.width
    const H = canvas.height
    const dst = outData.data
    const sDev = s * dpr
    const invLat = 1 / LAT
    let di = 0
    for (let y = 0; y < H; y++) {
      const gy = y * invLat
      const gy0 = gy | 0
      const fyL = gy - gy0
      const row0 = gy0 * latW
      const row1 = row0 + latW
      for (let x = 0; x < W; x++, di += 4) {
        const gx = x * invLat
        const gx0 = gx | 0
        const fxL = gx - gx0
        const a = row0 + gx0
        const b = row1 + gx0
        const Fx =
          (latFX[a] + (latFX[a + 1] - latFX[a]) * fxL) * (1 - fyL) +
          (latFX[b] + (latFX[b + 1] - latFX[b]) * fxL) * fyL
        const Fy =
          (latFY[a] + (latFY[a + 1] - latFY[a]) * fxL) * (1 - fyL) +
          (latFY[b] + (latFY[b + 1] - latFY[b]) * fxL) * fyL
        const sxf = x - padDev + sDev * Fx
        const syf = y - padDev + sDev * Fy
        const dx1 = Math.min(sxf, sw - sxf)
        const dy1 = Math.min(syf, sh - syf)
        let d: number
        if (dx1 < rr && dy1 < rr) {
          const ax = rr - dx1
          const ay = rr - dy1
          d = rr - Math.sqrt(ax * ax + ay * ay)
        } else {
          d = Math.min(dx1, dy1)
        }
        if (d <= 0) {
          dst[di + 3] = 0
          continue
        }
        let sx0 = Math.floor(sxf)
        let sy0 = Math.floor(syf)
        if (sx0 < 0) sx0 = 0
        else if (sx0 > sw - 2) sx0 = sw - 2
        if (sy0 < 0) sy0 = 0
        else if (sy0 > sh - 2) sy0 = sh - 2
        const u = Math.min(Math.max(sxf - sx0, 0), 1)
        const v = Math.min(Math.max(syf - sy0, 0), 1)
        const w00 = (1 - u) * (1 - v)
        const w10 = u * (1 - v)
        const w01 = (1 - u) * v
        const w11 = u * v
        const i00 = (sy0 * sw + sx0) * 4
        const i10 = i00 + 4
        const i01 = i00 + sw * 4
        const i11 = i01 + 4
        dst[di] = snapData[i00] * w00 + snapData[i10] * w10 + snapData[i01] * w01 + snapData[i11] * w11
        dst[di + 1] = snapData[i00 + 1] * w00 + snapData[i10 + 1] * w10 + snapData[i01 + 1] * w01 + snapData[i11 + 1] * w11
        dst[di + 2] = snapData[i00 + 2] * w00 + snapData[i10 + 2] * w10 + snapData[i01 + 2] * w01 + snapData[i11 + 2] * w11
        dst[di + 3] = d >= 1 ? 255 : 255 * d
      }
    }
    cctx.putImageData(outData, 0, 0)
  }

  card.classList.add('is-bending')
  let raf = 0
  const t0 = performance.now()
  const tick = (now: number) => {
    const p = Math.min((now - t0) / durMs, 1)
    const e = Math.min(Math.max(ease(p), 0), 1)
    const env = Math.sin(Math.PI * e)
    const p2 = Math.min((now - t0) / Math.max(flightMs, 1), 1)
    renderBend(strength * sign * env, rFrom + (rTo - rFrom) * flightEase(p2))
    if (p < 1) raf = requestAnimationFrame(tick)
    else card.classList.remove('is-bending')
  }
  raf = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(raf)
    card.classList.remove('is-bending')
  }
}

/* ------------------------------------------------------------------ */
/* Gallery                                                             */
/* ------------------------------------------------------------------ */

export default function TiltGallery({ images, title = 'صور المنتج', subtitle, fit = 'contain', head = true, className = '' }: Props) {
  const [front, setFront] = useState(0)
  const [phase, setPhase] = useState<Phase>('closed')
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [fanned, setFanned] = useState(false)
  const [held, setHeld] = useState(false)
  const [lightboxSrc, setLightboxSrc] = useState('')
  const [lightboxAlt, setLightboxAlt] = useState('')

  const stackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const lbRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLButtonElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bendImgRef = useRef<HTMLImageElement | null>(null)
  const pointerInside = useRef(false)
  const closeTimer = useRef<number | null>(null)
  const phaseRef = useRef<Phase>('closed')
  const cancelBend = useRef<() => void>(() => {})
  const prevK = useRef<number[]>([])
  const fromRef = useRef({ x: 0, y: 0, scale: 0.66, rot: '0deg' })

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    if (!images.length) return
    setFront((f) => Math.min(f, images.length - 1))
  }, [images.length])

  /* Position every card in its slot. */
  useLayoutEffect(() => {
    const n = images.length
    if (!n) return
    cardRefs.current.forEach((card, i) => {
      if (!card) return
      const k = ((i - front + n + 2) % n) - 2
      const s = slotFor(k)
      const previous = prevK.current[i]
      const jump = previous !== undefined && Math.abs(k - previous) > 2
      if (jump) {
        card.classList.add('is-no-transition')
        void card.offsetWidth
      }
      card.style.setProperty('--cx', `${s.cx}px`)
      card.style.setProperty('--cy', `${s.cy}px`)
      card.style.setProperty('--rot', `${s.rot}deg`)
      card.style.setProperty('--dx', `${s.dx}px`)
      card.style.setProperty('--dy', `${s.dy}px`)
      card.style.setProperty('--drot', `${s.drot}deg`)
      card.style.setProperty('--z', String(s.z))
      if (jump) {
        void card.offsetWidth
        card.classList.remove('is-no-transition')
      }
      prevK.current[i] = k
    })
  }, [front, images.length])

  /* Body scroll lock while the photo is open. */
  const closed = phase === 'closed'
  useEffect(() => {
    if (closed) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      if (document.body.style.overflow === 'hidden') document.body.style.overflow = previous
    }
  }, [closed])

  const go = useCallback(
    (step: number) => {
      const n = images.length
      if (n < 2) return
      const hadFocus = cardRefs.current.includes(document.activeElement as HTMLButtonElement)
      const next = (front + step + n) % n
      setFront(next)
      if (hadFocus) requestAnimationFrame(() => cardRefs.current[next]?.focus({ preventScroll: true }))
    },
    [front, images.length],
  )

  const openPhoto = useCallback(
    (index: number) => {
      if (phaseRef.current !== 'closed') return
      const thumb = cardRefs.current[index]
      if (!thumb) return
      const thumbImg = thumb.querySelector('img')
      if (!thumbImg) return
      const src = thumbImg.currentSrc || thumbImg.src
      if (!src) return
      const c = thumb.getBoundingClientRect()
      const tr = getComputedStyle(thumb).rotate
      fromRef.current = {
        x: c.left + c.width / 2 - window.innerWidth / 2,
        y: c.top + c.height / 2 - window.innerHeight / 2,
        scale: c.width / OPEN_W,
        rot: tr && tr !== 'none' ? tr : '0deg',
      }
      setLightboxSrc(src)
      setLightboxAlt(thumbImg.alt || title)
      setOpenIndex(index)
      setPhase('prep')
      setHeld(true)
    },
    [title],
  )

  /* Set the start position, force a reflow, then fly open. */
  useLayoutEffect(() => {
    if (openIndex == null || phase !== 'prep') return
    const card = tiltRef.current
    if (!card) return
    card.style.setProperty('--from-x', `${fromRef.current.x}px`)
    card.style.setProperty('--from-y', `${fromRef.current.y}px`)
    card.style.setProperty('--from-rot', fromRef.current.rot)
    card.style.setProperty('--tg-closed-scale', String(fromRef.current.scale))
    card.classList.add('is-prep')
    void card.offsetWidth
    card.classList.remove('is-prep')
    card.classList.add('is-open')
    setPhase('open')
  }, [openIndex, phase])

  useEffect(() => {
    if (phase !== 'open' || openIndex == null) return
    tiltRef.current?.focus({ preventScroll: true })
    const visible = imgRef.current
    if (!visible) return
    let cancelled = false
    bendImgRef.current = null
    const source = new Image()
    source.crossOrigin = 'anonymous'
    source.decoding = 'async'
    const start = () => {
      if (cancelled || !source.naturalWidth) return
      bendImgRef.current = source
      const card = tiltRef.current
      const canvas = canvasRef.current
      if (!card || !canvas) return
      cancelBend.current()
      cancelBend.current = runBend(card, source, canvas, 1, OPEN_DUR, fit)
    }
    source.onload = start
    source.onerror = () => {
      bendImgRef.current = null
    }
    source.src = lightboxSrc
    if (source.complete && source.naturalWidth) start()
    return () => {
      cancelled = true
      source.onload = null
      source.onerror = null
    }
  }, [phase, openIndex, lightboxSrc, fit])

  const closePhoto = useCallback(() => {
    if (phaseRef.current !== 'open' && phaseRef.current !== 'prep') return
    if (openIndex == null) return
    const card = tiltRef.current
    const stack = stackRef.current
    if (!card || !stack) return
    const n = images.length
    if (!n) return
    const willFan = pointerInside.current
    const k = ((openIndex - front + n + 2) % n) - 2
    const s = slotFor(k)
    const cx = willFan ? s.cx + s.dx : s.cx
    const cy = willFan ? s.cy + s.dy * SPREAD : s.cy
    const rot = willFan ? s.rot + s.drot * ROTATION : s.rot
    const r = stack.getBoundingClientRect()
    const thumb = cardRefs.current[openIndex]
    const thumbWidth = thumb ? thumb.getBoundingClientRect().width : CARD_W
    card.style.setProperty('--from-x', `${r.left + cx + CARD_W / 2 - window.innerWidth / 2}px`)
    card.style.setProperty('--from-y', `${r.top + cy + CARD_H / 2 - window.innerHeight / 2}px`)
    card.style.setProperty('--from-rot', `${rot}deg`)
    card.style.setProperty('--tg-closed-scale', String(thumbWidth / OPEN_W))
    void card.offsetWidth
    card.classList.remove('is-open')
    card.classList.add('is-closing')
    setPhase('closing')
    if (!willFan) setFanned(false)
    const img = bendImgRef.current
    const canvas = canvasRef.current
    if (img && canvas) {
      cancelBend.current()
      cancelBend.current = runBend(card, img, canvas, -0.6, CLOSE_DUR, fit)
    }
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      setOpenIndex(null)
      setPhase('closed')
      setHeld(false)
      const thumb = cardRefs.current[openIndex]
      if (thumb && thumb.classList.contains('is-front')) thumb.focus({ preventScroll: true })
      closeTimer.current = null
    }, CLOSE_DUR)
  }, [openIndex, front, images.length, fit])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === 'open' || phaseRef.current === 'prep') {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          closePhoto()
        }
        return
      }
      if (phaseRef.current === 'closing' && e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (phaseRef.current === 'closed' && stackRef.current?.contains(document.activeElement)) {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          go(1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          go(-1)
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [closePhoto, go])

  useEffect(
    () => () => {
      cancelBend.current()
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
    },
    [],
  )

  if (!images.length) return null

  const n = images.length
  const meta = subtitle ? subtitle : `${n.toLocaleString('ar-EG')} ${n === 1 ? 'صورة' : 'صور'}`

  return (
    <div className={`tg-gallery ${className}`}>
      {head && (
        <div className="tg-head">
          <p className="tg-title">{title}</p>
          <p className="tg-meta">{meta}</p>
        </div>
      )}

      <div
        className="tg-viewport"
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return
          pointerInside.current = true
          if (phaseRef.current === 'closed') setFanned(true)
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse') return
          pointerInside.current = false
          if (phaseRef.current === 'closed') setFanned(false)
        }}
      >
        {n > 1 && (
          <button type="button" className="tg-nav" onClick={() => go(-1)} aria-label="الصورة السابقة">
            <ChevronLeft size={16} className="rtl:rotate-180" />
          </button>
        )}

        <div ref={stackRef} className={`tg-stack${fanned ? ' is-fanned' : ''}${held ? ' is-held' : ''}`} aria-label="مكدس صور المنتج">
          {images.map((ref, i) => {
            const k = ((i - front + n + 2) % n) - 2
            const out = Math.abs(k) > 1
            const isFront = k === 0
            return (
              <button
                key={`${ref}-${i}`}
                ref={(el) => {
                  cardRefs.current[i] = el
                }}
                type="button"
                className={`tg-card${isFront ? ' is-front' : ''}${out ? ' is-out' : ''}${openIndex === i && phase !== 'closed' ? ' is-lifted' : ''}`}
                onClick={() => {
                  if (isFront) openPhoto(i)
                  else if (Math.abs(k) === 1) setFront(i)
                }}
                aria-label={`فتح الصورة ${i + 1}`}
                aria-hidden={isFront ? undefined : true}
                tabIndex={isFront ? 0 : -1}
              >
                <CardImage refId={ref} alt={`${subtitle || title} ${i + 1}`} fit={fit} />
                <span className="tg-card-ring" aria-hidden="true" />
              </button>
            )
          })}
        </div>

        {n > 1 && (
          <button type="button" className="tg-nav" onClick={() => go(1)} aria-label="الصورة التالية">
            <ChevronRight size={16} className="rtl:rotate-180" />
          </button>
        )}
      </div>

      {openIndex != null &&
        createPortal(
          <div
            ref={lbRef}
            className={`tg-lb${phase === 'open' || phase === 'prep' ? ' is-open' : ''}`}
            aria-hidden={phase === 'closed'}
            inert={phase === 'closed'}
            onClick={(e) => {
              if (e.target === e.currentTarget) closePhoto()
            }}
          >
            <div className="tg-lb-stage" role="dialog" aria-modal="true" aria-label={lightboxAlt || title}>
              <button
                ref={tiltRef}
                type="button"
                className="tg-tilt-card"
                aria-expanded={phase === 'open'}
                aria-label="إغلاق الصورة"
                onClick={closePhoto}
              >
                <img
                  ref={imgRef}
                  className={`tg-tilt-img${fit === 'contain' ? ' is-contain' : ''}`}
                  src={lightboxSrc}
                  alt={lightboxAlt}
                  width={OPEN_W}
                  height={OPEN_H}
                />
                <canvas ref={canvasRef} className="tg-tilt-canvas" aria-hidden="true" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}

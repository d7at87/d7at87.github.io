import { useEffect, useState } from 'react'
import type { Lang, LText, Settings } from './cms/types'
import { getMedia } from './cms/media'

export interface BIPEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BIPEvent
  }
}

export function usePWAInstall() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const onPrompt = (e: BIPEvent) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async (): Promise<boolean> => {
    if (!deferred) return false
    deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
    return true
  }

  return { canInstall: !!deferred, installed, install }
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}


/* ------------------- Admin-managed PWA identity ------------------- */

let activeBlobURLs: string[] = []
let renderSequence = 0

function replaceBlobURLs(next: string[]): void {
  const previous = activeBlobURLs
  activeBlobURLs = next
  for (const url of previous) URL.revokeObjectURL(url)
}

function setMeta(name: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.name = name
    document.head.appendChild(el)
  }
  el.content = content
}

function setLink(rel: string, href: string, extra: Record<string, string> = {}): HTMLLinkElement {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
  for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v)
  return el
}

async function sourceBlob(ref: string): Promise<Blob | null> {
  try {
    if (ref.startsWith('media:')) return await getMedia(ref.slice('media:'.length))
    if (ref.startsWith('data:') || ref.startsWith('blob:')) {
      const res = await fetch(ref)
      return res.ok ? await res.blob() : null
    }
    const res = await fetch(ref, { cache: 'no-cache', mode: 'cors' })
    return res.ok ? await res.blob() : null
  } catch {
    return null
  }
}

async function squarePNG(source: Blob, size: number, maskable = false, background = '#faf7f1'): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(source)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.clearRect(0, 0, size, size)
    if (maskable) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, size, size)
    }
    const pad = Math.round(size * (maskable ? 0.14 : 0.05))
    const inner = size - pad * 2
    const scale = Math.min(inner / bmp.width, inner / bmp.height)
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const x = Math.round((size - w) / 2)
    const y = Math.round((size - h) / 2)
    ctx.drawImage(bmp, x, y, w, h)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return null
    const url = URL.createObjectURL(blob)
    return url
  } catch {
    return null
  }
}

function L(v: LText | undefined, lang: Lang, fallback = ''): string {
  return v?.[lang]?.trim() || v?.ar?.trim() || v?.he?.trim() || fallback
}

function safeStartPath(v: string | undefined, fallback: string): string {
  const value = (v || '').trim()
  if (!value) return fallback
  return value
}

/** Apply every admin-controlled PWA field to document + manifest. */
export async function applyPWAManifest(settings: Settings, lang: Lang): Promise<void> {
  if (typeof document === 'undefined') return
  const seq = ++renderSequence
  const pwa = settings.pwa ?? {}
  const siteName = L(settings.siteName, lang, 'أشور')
  const appName = pwa.appName?.trim() || siteName
  const shortName = pwa.shortName?.trim() || appName.slice(0, 24)
  const description = pwa.description?.trim() || L(settings.siteName, lang, appName)
  const themeColor = pwa.themeColor?.trim() || '#14110b'
  const backgroundColor = pwa.backgroundColor?.trim() || '#faf7f1'
  const display = pwa.display ?? 'standalone'
  const orientation = pwa.orientation ?? 'portrait'
  const startUrl = safeStartPath(pwa.startUrl, '/')
  const scope = safeStartPath(pwa.scope, '/')
  const iconRef = pwa.icon?.trim()

  let icon192 = '/icons/icon-192.png'
  let icon512 = '/icons/icon-512.png'
  let maskable512 = '/icons/maskable-512.png'
  let appleTouch = '/icons/apple-touch-icon.png'
  let favicon: string | null = null
  const createdURLs: string[] = []

  if (iconRef) {
    const source = await sourceBlob(iconRef)
    if (source) {
      const [i192, i512, mask, apple] = await Promise.all([
        squarePNG(source, 192, false, backgroundColor),
        squarePNG(source, 512, false, backgroundColor),
        squarePNG(source, 512, true, backgroundColor),
        squarePNG(source, 180, false, backgroundColor),
      ])
      if (i192) {
        icon192 = i192
        createdURLs.push(i192)
      }
      if (i512) {
        icon512 = i512
        createdURLs.push(i512)
      }
      if (mask) {
        maskable512 = mask
        createdURLs.push(mask)
      }
      if (apple) {
        appleTouch = apple
        createdURLs.push(apple)
      }
      if (i192) favicon = i192
    }
  }

  if (seq !== renderSequence) {
    for (const url of createdURLs) URL.revokeObjectURL(url)
    return
  }

  const manifestURL = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify({
          name: appName,
          short_name: shortName,
          description,
          id: startUrl,
          start_url: startUrl,
          scope,
          display,
          orientation,
          dir: lang === 'he' ? 'rtl' : 'rtl',
          lang,
          background_color: backgroundColor,
          theme_color: themeColor,
          categories: ['shopping', 'lifestyle'],
          icons: [
            { src: icon192, sizes: '192x192', type: 'image/png' },
            { src: icon512, sizes: '512x512', type: 'image/png' },
            { src: maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        }),
      ],
      { type: 'application/manifest+json' },
    ),
  )
  createdURLs.push(manifestURL)

  setLink('manifest', manifestURL)
  setLink('icon', favicon || '/favicon.svg', favicon ? { type: 'image/png' } : { type: 'image/svg+xml' })
  setLink('apple-touch-icon', appleTouch)
  setMeta('theme-color', themeColor)
  setMeta('description', description)
  setMeta('apple-mobile-web-app-title', shortName)
  setMeta('application-name', shortName)
  setMeta('apple-mobile-web-app-capable', 'yes')
  setMeta('mobile-web-app-capable', 'yes')
  document.title = appName
  replaceBlobURLs(createdURLs)
}

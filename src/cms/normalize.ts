import type { Category, Lang, LText, Notes, Product, PwaSettings, Settings, SiteData, VideoItem } from './types'
import { SEED_BRANDS, SEED_CATEGORIES, SEED_PRODUCTS, SEED_VIDEOS } from './seedCatalog'
import { SEED_CONTENT, SEED_SETTINGS, SEED_UI } from './seedSite'
import { cleanPlacements } from './product'

/**
 * Seeds + defensive normalisation.
 *
 * Every entry point (localStorage cache, remote payload, imported JSON file)
 * goes through `normalizeSiteData`, so a partial or hand-edited document can
 * never crash the storefront.
 */

export function seedData(): SiteData {
  return {
    products: SEED_PRODUCTS,
    categories: SEED_CATEGORIES,
    brands: SEED_BRANDS,
    videos: SEED_VIDEOS,
    content: SEED_CONTENT,
    ui: SEED_UI,
    settings: SEED_SETTINGS,
  }
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const v = Number(n)
  if (!Number.isFinite(v)) return fallback
  return Math.min(max, Math.max(min, v))
}

/** Merge `patch` over `base`: objects merge recursively, arrays replace. */
export function deepMerge<T>(base: T, patch: unknown): T {
  if (patch === undefined || patch === null) return base
  if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T
  if (isObj(base)) {
    if (!isObj(patch)) return base
    const out: Record<string, unknown> = { ...base }
    for (const [k, v] of Object.entries(patch)) {
      out[k] = deepMerge((base as Record<string, unknown>)[k], v)
    }
    return out as T
  }
  return patch as T
}

const EMPTY_NOTES: Notes = { top: [], heart: [], base: [] }

const PRODUCT_BASE: Product = {
  id: '',
  name: { ar: '', he: '' },
  latin: '',
  brand: '',
  categoryId: '',
  priceNum: 0,
  imageScale: undefined,
  description: { ar: '', he: '' },
  notes: { ar: EMPTY_NOTES, he: EMPTY_NOTES },
  longevity: { ar: '', he: '' },
  intensity: 3,
  variant: 0,
  colors: { accent: '#d4a24c', liquid: '#7a4a12' },
}

const CATEGORY_BASE: Category = {
  id: '',
  name: { ar: '', he: '' },
  desc: { ar: '', he: '' },
  color: '#d4a24c',
  image: undefined,
}

function normLText(v: LText): LText {
  return { ar: str(v.ar), he: str(v.he) }
}

function normNotes(v: Notes): Notes {
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])
  return { top: list(v.top), heart: list(v.heart), base: list(v.base) }
}

function normProduct(raw: unknown): Product | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null
  const p = deepMerge(PRODUCT_BASE, raw)
  p.name = normLText(p.name)
  p.description = normLText(p.description)
  p.longevity = normLText(p.longevity)
  p.notes = { ar: normNotes(p.notes.ar), he: normNotes(p.notes.he) }
  p.latin = str(p.latin)
  p.brand = str(p.brand)
  p.categoryId = str(p.categoryId)
  p.image = typeof p.image === 'string' && p.image ? p.image : undefined
  const extraImages = Array.isArray(p.images)
    ? p.images.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
    : []
  if (!p.image && extraImages.length > 0) p.image = extraImages.shift()
  p.images = extraImages.filter((x) => x !== p.image)
  if (p.images.length === 0) p.images = undefined
  const extraCats = Array.isArray(p.categoryIds)
    ? p.categoryIds.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
    : []
  p.categoryIds = Array.from(new Set(extraCats.filter((x) => x !== p.categoryId)))
  if (p.categoryIds.length === 0) p.categoryIds = undefined
  p.imageFit = p.imageFit === 'cover' ? 'cover' : undefined
  p.kind = p.kind === 'other' ? 'other' : undefined
  p.placements = cleanPlacements(p.placements)
  const rawSizes = Array.isArray(p.sizes) ? (p.sizes as unknown[]) : []
  const sizeIds = new Set<string>()
  p.sizes = rawSizes
    .filter(isObj)
    .map((s, i) => {
      const label = str(s.label).trim()
      let id = str(s.id).trim() || `s-${i + 1}`
      while (sizeIds.has(id)) id = `${id}-${i + 1}`
      sizeIds.add(id)
      const price = Number(s.priceNum)
      const old = Number(s.oldPriceNum)
      return {
        id,
        label,
        priceNum: Number.isFinite(price) && price >= 0 ? clamp(price, 0, 1e9, 0) : undefined,
        oldPriceNum: Number.isFinite(old) && old > 0 ? clamp(old, 0, 1e9, old) : undefined,
        soldOut: s.soldOut === true ? true : undefined,
      }
    })
    .filter((s) => s.label)
  if (p.sizes.length === 0) p.sizes = undefined
  const imageScale = Number(p.imageScale)
  p.imageScale = Number.isFinite(imageScale) && imageScale > 0 ? clamp(imageScale, 0.5, 3, 1) : undefined
  p.variant = p.variant === 1 || p.variant === 2 ? p.variant : 0
  p.intensity = Math.round(clamp(p.intensity, 1, 5, 3))
  p.priceNum = clamp(p.priceNum, 0, 1e9, 0)
  const old = Number(p.oldPriceNum)
  p.oldPriceNum = Number.isFinite(old) && old > 0 ? old : undefined
  return p
}

function normCategory(raw: unknown): Category | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null
  const c = deepMerge(CATEGORY_BASE, raw)
  c.name = normLText(c.name)
  c.desc = normLText(c.desc)
  c.color = str(c.color, '#d4a24c')
  c.image = typeof c.image === 'string' && c.image.trim() ? c.image : undefined
  c.featuredBadge = str(c.featuredBadge).trim() || undefined
  c.featuredTitle = c.featuredTitle && (str(c.featuredTitle.ar).trim() || str(c.featuredTitle.he).trim()) ? normLText(c.featuredTitle) : undefined
  return c
}

function normVideo(raw: unknown): VideoItem | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || typeof raw.src !== 'string' || !raw.src) return null
  return {
    id: raw.id,
    title: normLText(deepMerge({ ar: '', he: '' }, raw.title)),
    src: raw.src,
    poster: typeof raw.poster === 'string' && raw.poster ? raw.poster : undefined,
  }
}

function normSettings(s: Settings): Settings {
  const lang: Lang = s.defaultLang === 'he' ? 'he' : 'ar'
  return {
    ...s,
    siteName: normLText(s.siteName),
    currency: normLText(s.currency),
    address: normLText(s.address),
    defaultLang: lang,
    fontH: clamp(s.fontH, 0.85, 1.25, 1),
    fontB: clamp(s.fontB, 0.85, 1.25, 1),
    perPage: Math.round(clamp(s.perPage, 4, 48, 12)),
    pin: typeof s.pin === 'string' && s.pin ? s.pin : '1234',
    whatsapp: str(s.whatsapp).replace(/\D/g, ''),
    email: str(s.email),
    phone: str(s.phone),
    facebook: str(s.facebook),
    announcements: {
      ar: s.announcements.ar.filter((x) => typeof x === 'string'),
      he: s.announcements.he.filter((x) => typeof x === 'string'),
    },
    announcementBarVisible: s.announcementBarVisible !== false,
    announcementSpeed: clamp(s.announcementSpeed, 8, 120, 32),
    customSections: (() => {
      const ids = new Set<string>()
      return (Array.isArray(s.customSections) ? s.customSections : []).filter(isObj).map((raw, i) => {
        const id = str((raw as unknown as Record<string, unknown>).id).trim() || `sec-${i + 1}`
        const key = str((raw as unknown as Record<string, unknown>).key).trim() || id
        let uniqueKey = key
        let n = i + 1
        while (ids.has(uniqueKey)) {
          uniqueKey = `${key}-${n}`
          n += 1
        }
        ids.add(uniqueKey)
        const titleRaw = (raw as unknown as Record<string, unknown>).title
        const title = normLText(deepMerge({ ar: '', he: '' }, titleRaw))
        const subtitleRaw = (raw as unknown as Record<string, unknown>).subtitle
        const subtitle = normLText(deepMerge({ ar: '', he: '' }, subtitleRaw))
        return {
          id,
          key: uniqueKey,
          title,
          subtitle: subtitle.ar.trim() || subtitle.he.trim() ? subtitle : undefined,
          href: str((raw as unknown as Record<string, unknown>).href).trim() || undefined,
          mode: (raw as unknown as Record<string, unknown>).mode === 'rail' ? 'rail' : 'grid',
          visible: (raw as unknown as Record<string, unknown>).visible !== false,
        }
      })
    })(),
    featuredCategoryIds: Array.isArray(s.featuredCategoryIds)
      ? Array.from(new Set(s.featuredCategoryIds.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim())))
      : undefined,
    sectionOrder: Array.isArray(s.sectionOrder)
      ? Array.from(new Set(s.sectionOrder.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim())))
      : undefined,
    productGallery: s.productGallery === 'tilt' ? 'tilt' : 'default',
    sectionOverrides: (() => {
      const src = isObj(s.sectionOverrides) ? s.sectionOverrides : {}
      const out: NonNullable<Settings['sectionOverrides']> = {}
      for (const [key, raw] of Object.entries(src)) {
        if (!key || !isObj(raw)) continue
        const title = raw.title ? normLText(deepMerge({ ar: '', he: '' }, raw.title)) : undefined
        const subtitle = raw.subtitle ? normLText(deepMerge({ ar: '', he: '' }, raw.subtitle)) : undefined
        const viewAllLabel = raw.viewAllLabel ? normLText(deepMerge({ ar: '', he: '' }, raw.viewAllLabel)) : undefined
        out[key] = {
          title: title && (title.ar.trim() || title.he.trim()) ? title : undefined,
          subtitle: subtitle && (subtitle.ar.trim() || subtitle.he.trim()) ? subtitle : undefined,
          href: str(raw.href).trim() || undefined,
          viewAllLabel: viewAllLabel && (viewAllLabel.ar.trim() || viewAllLabel.he.trim()) ? viewAllLabel : undefined,
        }
      }
      return out
    })(),
    priceRanges: (() => {
      if (!Array.isArray(s.priceRanges)) return undefined
      const ids = new Set<string>()
      return s.priceRanges.filter(isObj).map((raw, i) => {
        const id = str(raw.id).trim() || `price-${i + 1}`
        let unique = id
        let n = i + 1
        while (ids.has(unique)) {
          unique = `${id}-${n}`
          n += 1
        }
        ids.add(unique)
        const title = raw.title ? normLText(deepMerge({ ar: '', he: '' }, raw.title)) : undefined
        const min = Number(raw.min)
        const max = Number(raw.max)
        return {
          id: unique,
          title: title && (title.ar.trim() || title.he.trim()) ? title : undefined,
          image: str(raw.image).trim() || undefined,
          visible: raw.visible !== false ? undefined : false,
          labelKey: str(raw.labelKey).trim() || undefined,
          min: Number.isFinite(min) && min >= 0 ? clamp(min, 0, 1e9, 0) : undefined,
          max: Number.isFinite(max) && max >= 0 ? clamp(max, 0, 1e9, max) : undefined,
        }
      })
    })(),
    priceTiles: (() => {
      const src = isObj(s.priceTiles) ? s.priceTiles : {}
      const out: NonNullable<Settings['priceTiles']> = {}
      for (const [key, raw] of Object.entries(src)) {
        if (!key || !isObj(raw)) continue
        const titleRaw = raw.title
        const title = titleRaw ? normLText(deepMerge({ ar: '', he: '' }, titleRaw)) : undefined
        out[key] = {
          title: title && (title.ar.trim() || title.he.trim()) ? title : undefined,
          image: str(raw.image).trim() || undefined,
          visible: raw.visible !== false ? undefined : false,
        }
      }
      return out
    })(),
    pwa: (() => {
      const src = isObj(s.pwa) ? s.pwa : {}
      const display = (['standalone', 'fullscreen', 'minimal-ui', 'browser'].includes(str(src.display)) ? str(src.display) : 'standalone') as PwaSettings['display']
      const orientation = (['any', 'portrait', 'landscape'].includes(str(src.orientation)) ? str(src.orientation) : 'portrait') as PwaSettings['orientation']
      return {
        appName: str(src.appName).trim() || undefined,
        shortName: str(src.shortName).trim() || undefined,
        description: str(src.description).trim() || undefined,
        icon: str(src.icon).trim() || undefined,
        themeColor: str(src.themeColor).trim() || undefined,
        backgroundColor: str(src.backgroundColor).trim() || undefined,
        display,
        orientation,
        startUrl: str(src.startUrl).trim() || undefined,
        scope: str(src.scope).trim() || undefined,
      }
    })(),
    heroBg: {
      type: s.heroBg.type === 'image' ? 'image' : 'video',
      video: str(s.heroBg.video),
      image: str(s.heroBg.image),
    },
  }
}

export function normalizeSiteData(raw: unknown): SiteData {
  const seed = seedData()
  if (!isObj(raw)) return seed
  const src = raw as Partial<SiteData>

  const products = Array.isArray(src.products)
    ? src.products.map(normProduct).filter((p): p is Product => p !== null)
    : seed.products

  const categories = Array.isArray(src.categories)
    ? src.categories.map(normCategory).filter((c): c is Category => c !== null)
    : seed.categories

  const brands = Array.isArray(src.brands)
    ? src.brands.filter((b): b is string => typeof b === 'string' && b.trim() !== '')
    : seed.brands

  const videos = Array.isArray(src.videos)
    ? src.videos.map(normVideo).filter((v): v is VideoItem => v !== null)
    : seed.videos

  return {
    products,
    categories,
    brands,
    videos,
    content: deepMerge(seed.content, src.content),
    ui: deepMerge(seed.ui, src.ui),
    settings: normSettings(deepMerge(seed.settings, src.settings)),
  }
}

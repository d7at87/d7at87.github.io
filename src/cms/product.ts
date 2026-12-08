import type { Lang, Product, ProductSize } from './types'

/** أقسام الواجهة التي يمكن تخصيص ظهور المنتج فيها من لوحة التحكم. */
export const PLACEMENTS = [
  { key: 'offers', ar: 'العروض', he: 'מבצעים' },
  { key: 'new', ar: 'وصل حديثاً', he: 'חדש בחנות' },
  { key: 'best', ar: 'الأكثر مبيعاً', he: 'רבי המכר' },
  { key: 'featured', ar: 'مجموعات مختارة', he: 'קולקציות מומלצות' },
  { key: 'gifts', ar: 'مجموعات الهدايا', he: 'ערכות מתנה' },
  { key: 'arabic', ar: 'العطور العربية', he: 'בשמים ערביים' },
  { key: 'niche', ar: 'عطور النيش', he: 'בשמי ניש' },
  { key: 'testers', ar: 'تسترات', he: 'טסטרים' },
  { key: 'blackFriday', ar: 'منتجات الجمعة السوداء', he: 'מוצרי בלאק פריידי' },
] as const

export type PlacementKey = (typeof PLACEMENTS)[number]['key'] | (string & {})

export function cleanPlacements(value: unknown): PlacementKey[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out = Array.from(
    new Set(value.filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim())),
  )
  return out.length ? out : undefined
}

/** كل صور المنتج: الرئيسية أولاً ثم الإضافية، بلا تكرار. */
export function productImages(p: Product): string[] {
  const out: string[] = []
  for (const ref of [p.image, ...(p.images ?? [])]) {
    if (typeof ref === 'string' && ref && !out.includes(ref)) out.push(ref)
  }
  return out
}

/** كل تصنيفات المنتج: الرئيسي أولاً ثم الإضافية. */
export function productCategoryIds(p: Product): string[] {
  const out: string[] = []
  for (const id of [p.categoryId, ...(p.categoryIds ?? [])]) {
    if (typeof id === 'string' && id && !out.includes(id)) out.push(id)
  }
  return out
}

/** هل اختار المدير أقساماً صريحة لهذا المنتج؟ */
export function hasExplicitPlacements(p: Product): boolean {
  return Array.isArray(p.placements) && p.placements.length > 0
}

/**
 * هل يظهر المنتج في قسم معيّن؟
 * عند عدم اختيار أقسام من لوحة التحكم تعمل القواعد القديمة (جديد/الأكثر مبيعاً/الخصم...).
 */
export function inPlacement(p: Product, key: PlacementKey): boolean {
  if (hasExplicitPlacements(p)) return Boolean(p.placements?.includes(key))
  switch (key) {
    case 'offers':
      return Boolean(p.oldPriceNum && p.priceNum < p.oldPriceNum)
    case 'new':
      return Boolean(p.isNew)
    case 'best':
      return Boolean(p.isBestSeller)
    default:
      return false
  }
}

/** اسم القسم بلغة الواجهة. */
export function placementName(key: PlacementKey, lang: Lang): string {
  return PLACEMENTS.find((p) => p.key === key)?.[lang] ?? key
}

/** أحجام المنتج غير الفارغة. */
export function productSizes(p: Product): ProductSize[] {
  return Array.isArray(p.sizes) ? p.sizes.filter((s) => Boolean(s) && typeof s.label === 'string' && s.label.trim()) : []
}

/** مفتاح السلة: المنتج وحده أو المنتج + الحجم. */
export function cartKey(id: string, sizeId?: string): string {
  return sizeId ? `${id}::${sizeId}` : id
}

export function parseCartKey(key: string): { id: string; sizeId?: string } {
  const sep = key.indexOf('::')
  if (sep === -1) return { id: key }
  return { id: key.slice(0, sep), sizeId: key.slice(sep + 2) || undefined }
}

/** الحجم المختار إن وُجد. */
export function findSize(p: Product, sizeId?: string): ProductSize | undefined {
  if (!sizeId) return undefined
  return productSizes(p).find((s) => s.id === sizeId)
}

/** السعر الفعّال للمنتج أو الحجم. */
export function sizePrice(p: Product, sizeId?: string): number {
  return findSize(p, sizeId)?.priceNum ?? p.priceNum
}

/** السعر قبل الخصم الفعّال. */
export function sizeOldPrice(p: Product, sizeId?: string): number | undefined {
  if (!sizeId) return p.oldPriceNum
  return findSize(p, sizeId)?.oldPriceNum
}

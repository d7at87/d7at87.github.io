import type { Lang, Product } from './types'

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

export type PlacementKey = (typeof PLACEMENTS)[number]['key']

const PLACEMENT_KEYS = new Set<string>(PLACEMENTS.map((p) => p.key))

export function cleanPlacements(value: unknown): PlacementKey[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out = Array.from(new Set(value.filter((v): v is string => typeof v === 'string' && PLACEMENT_KEYS.has(v))))
  return out.length ? (out as PlacementKey[]) : undefined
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

export const DEFAULT_SECTION_ORDER = [
  'blackFriday',
  'brands',
  'onSale',
  'featured',
  'price',
  'testers',
  'new',
  'best',
  'gifts',
  'arabic',
  'niche',
] as const

export const PRODUCT_SECTION_KEYS = ['testers', 'new', 'best', 'gifts', 'arabic', 'niche'] as const

/** Merge saved order with currently known keys, drop removed keys, append new keys. */
export function orderedSectionKeys(order: string[] | undefined, customKeys: string[] = [], includeUnlisted = true): string[] {
  const known = Array.from(new Set<string>([...DEFAULT_SECTION_ORDER, ...customKeys]))
  const source = order ?? (DEFAULT_SECTION_ORDER as readonly string[])
  const out: string[] = []
  for (const key of includeUnlisted ? [...source, ...known] : source) {
    if (!known.includes(key) || out.includes(key)) continue
    out.push(key)
  }
  return out
}

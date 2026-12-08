import { useSite } from '../../cms/store'
import type { Product } from '../../cms/types'
import { hasExplicitPlacements, inPlacement, productCategoryIds, type PlacementKey } from '../../cms/product'
import { categoryHref } from '../../catalog'
import { RamCard, RamDivider, RamLayout, RamTitle, RamViewAll, useStoreSection } from './RamParts'

const EMPTY_LTEXT = { ar: '', he: '' }

interface RowProps {
  onSelect: (p: Product) => void
  onAdd: (id: string) => void
}

interface Row {
  key: string
  title: string
  href: string
  items: Product[]
  heading: 'light' | 'bold'
  badge?: string
  badgeClass?: string
}

function dedupeFill(list: Product[], pool: Product[], min: number): Product[] {
  const out = [...list]
  for (const p of pool) {
    if (out.length >= min) break
    if (!out.some((x) => x.id === p.id)) out.push(p)
  }
  return out
}

/**
 * منتجات قسم: إذا استخدم المدير اختيار الأقسام الصريح، تظهر المنتجات المعيّنة للقسم فقط؛
 * وإلا تُستكمل تلقائياً بالمنتجات المناسبة.
 */
function sectionItems(
  visible: Product[],
  key: PlacementKey,
  fallbackPick: (list: Product[]) => Product[],
  max: number,
): Product[] {
  // منتجات عيّنها المدير صراحةً لهذا القسم
  const explicitlyAssigned = visible.filter((p) => hasExplicitPlacements(p) && p.placements?.includes(key))
  if (explicitlyAssigned.length > 0) return explicitlyAssigned.slice(0, max)

  // المنتجات التي لم يختر لها أقساماً يمكن أن تظهر تلقائياً؛ المنتجات المعيّنة لأقسام أخرى لا تُملأ هنا
  const autoPool = visible.filter((p) => !hasExplicitPlacements(p))
  if (autoPool.length === 0) return []
  return dedupeFill(fallbackPick(autoPool), autoPool, Math.min(4, max)).slice(0, max)
}

export function OnSaleRow({ onSelect, onAdd }: RowProps) {
  const { data, t, L } = useSite()
  const section = useStoreSection('onSale', 'grid')
  const visible = data.products.filter((p) => !p.hidden)
  const meta = data.settings.sectionOverrides?.onSale ?? {}
  const items = sectionItems(visible, 'offers', (list) => list.filter((p) => inPlacement(p, 'offers')), 12)
  if (!section.visible || items.length === 0) return null

  return (
    <section className="rm bg-white px-0 py-12 lg:py-14">
      <div className="rm-container">
        <h2 className="rm-h2">{L(meta.title ?? EMPTY_LTEXT) || t('onSale')}</h2>
        {L(meta.subtitle ?? EMPTY_LTEXT) && <p className="rm-subtitle">{L(meta.subtitle ?? EMPTY_LTEXT)}</p>}
        <div className="mt-9">
          <RamLayout mode={section.mode}>
            {items.map((p) => (
              <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} />
            ))}
          </RamLayout>
        </div>
        <RamViewAll href={meta.href || '#/price/sale'} label={L(meta.viewAllLabel ?? EMPTY_LTEXT) || t('viewAll')} />
      </div>
    </section>
  )
}

export default function ProductRows({ onSelect, onAdd, onlyKey }: RowProps & { onlyKey?: string }) {
  const { data, lang, t, L } = useSite()
  const layouts = data.settings.layouts ?? {}
  const visibility = data.settings.visibility ?? {}
  const overrides = data.settings.sectionOverrides ?? {}
  const visible = data.products.filter((p) => !p.hidden)
  const firstCat = data.categories[0]?.id ?? ''
  const lastCat = data.categories[data.categories.length - 1]?.id ?? ''

  const testers = (list: Product[]) =>
    list.filter((p) => /tester|تستر/i.test(p.latin) || /تستر/i.test(p.name.ar))
  const arabic = (list: Product[]) => list.filter((p) => (firstCat ? productCategoryIds(p).includes(firstCat) : false))
  const niche = (list: Product[]) => list.filter((p) => p.priceNum >= 400 || (lastCat ? productCategoryIds(p).includes(lastCat) : false))
  const gifts = (list: Product[]) => list.filter((p) => /gift|set|coffret/i.test(p.latin) || /هدية|مجموعة/i.test(p.name.ar))

  const allRows: Row[] = [
    {
      key: 'testers',
      title: t('testers'),
      href: '#/collections',
      items: sectionItems(visible, 'testers', testers, 4),
      heading: 'bold',
      badge: lang === 'ar' ? 'تستر' : 'Tester',
      badgeClass: 'rm-badge-tester',
    },
    {
      key: 'new',
      title: t('newArrivals'),
      href: '#/collections/new',
      items: sectionItems(visible, 'new', (list) => list.filter((p) => inPlacement(p, 'new')), 4),
      heading: 'light',
    },
    {
      key: 'best',
      title: t('bestSellers'),
      href: '#/collections/best',
      items: sectionItems(visible, 'best', (list) => list.filter((p) => inPlacement(p, 'best')), 4),
      heading: 'light',
    },
    {
      key: 'gifts',
      title: t('giftSets'),
      href: '#/gifts',
      items: sectionItems(visible, 'gifts', gifts, 4),
      heading: 'light',
    },
    {
      key: 'arabic',
      title: t('arabicPerfumes'),
      href: firstCat ? categoryHref(firstCat) : '#/collections',
      items: sectionItems(visible, 'arabic', arabic, 4),
      heading: 'light',
    },
    {
      key: 'niche',
      title: t('nichePerfumes'),
      href: '#/collections',
      items: sectionItems(visible, 'niche', niche, 4),
      heading: 'light',
    },
  ]

  const rows = allRows.filter((row) => row.items.length > 0 && visibility[row.key] !== false)

  const customSections = (data.settings.customSections ?? [])
    .filter((sec) => sec.visible !== false && visibility[sec.key] !== false)
    .map((sec) => ({
      ...sec,
      items: sectionItems(visible, sec.key, () => [], 4),
    }))
    .filter((sec) => sec.items.length > 0)

  if (onlyKey) {
    const custom = customSections.find((sec) => sec.key === onlyKey)
    if (custom) {
      const meta = overrides[custom.key] ?? {}
      return (
        <section className="rm bg-white px-0 py-12 lg:py-14">
          <div className="rm-container">
            <RamTitle title={L(meta.title ?? EMPTY_LTEXT) || L(custom.title)} sub={L(meta.subtitle ?? EMPTY_LTEXT) || (custom.subtitle ? L(custom.subtitle) : undefined)} />
            <div className="mt-9">
              <RamLayout mode={(layouts[custom.key] ?? custom.mode ?? 'grid') as 'rail' | 'grid'}>
                {custom.items.map((p) => (
                  <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} />
                ))}
              </RamLayout>
            </div>
            <RamViewAll
              href={custom.href || meta.href || '#/collections'}
              label={L(meta.viewAllLabel ?? EMPTY_LTEXT) || t('viewAll')}
            />
          </div>
        </section>
      )
    }

    const row = rows.find((x) => x.key === onlyKey)
    if (!row) return null
    const meta = overrides[row.key] ?? {}
    const title = L(meta.title ?? EMPTY_LTEXT) || row.title
    const subtitle = L(meta.subtitle ?? EMPTY_LTEXT)
    return (
      <section className="rm bg-white px-0 py-12 lg:py-14">
        <div className="rm-container">
          <h2
            className={
              row.heading === 'bold'
                ? 'rm-heading mx-auto text-center text-[clamp(1.5rem,2.6vw,1.85rem)] text-[#1c1c1c]'
                : 'rm-h2'
            }
          >
            {title}
          </h2>
          {subtitle && <p className="rm-subtitle mx-auto max-w-2xl text-center">{subtitle}</p>}
          <div className="mt-9">
            <RamLayout mode={(layouts[row.key] ?? 'grid') as 'rail' | 'grid'}>
              {row.items.map((p) => (
                <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} badge={row.badge} badgeClass={row.badgeClass} />
              ))}
            </RamLayout>
          </div>
          <RamViewAll href={meta.href || row.href} label={L(meta.viewAllLabel ?? EMPTY_LTEXT) || t('viewAll')} />
        </div>
      </section>
    )
  }

  if (rows.length === 0 && customSections.length === 0) return null

  return (
    <div className="rm bg-white pb-4">
      {rows.map((row, i) => (
        <div key={row.key}>
          {i > 0 && <RamDivider />}
          <section className="py-12 lg:py-14">
            <div className="rm-container">
              <h2
                className={
                  row.heading === 'bold'
                    ? 'rm-heading mx-auto text-center text-[clamp(1.5rem,2.6vw,1.85rem)] text-[#1c1c1c]'
                    : 'rm-h2'
                }
              >
                {row.title}
              </h2>
              <div className="mt-9">
                <RamLayout mode={(layouts[row.key] ?? 'grid') as 'rail' | 'grid'}>
                  {row.items.map((p) => (
                    <RamCard
                      key={p.id}
                      perfume={p}
                      onSelect={onSelect}
                      onAdd={onAdd}
                      badge={row.badge}
                      badgeClass={row.badgeClass}
                    />
                  ))}
                </RamLayout>
              </div>
              <RamViewAll href={row.href} label={t('viewAll')} />
            </div>
          </section>
        </div>
      ))}

      {customSections.map((sec, i) => (
        <div key={sec.id}>
          {(rows.length > 0 || i > 0) && <RamDivider />}
          <section className="py-12 lg:py-14">
            <div className="rm-container">
              <RamTitle title={L(sec.title)} sub={sec.subtitle ? L(sec.subtitle) : undefined} />
              <div className="mt-9">
                <RamLayout mode={(layouts[sec.key] ?? sec.mode ?? 'grid') as 'rail' | 'grid'}>
                  {sec.items.map((p) => (
                    <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} />
                  ))}
                </RamLayout>
              </div>
              <RamViewAll href={sec.href || '#/collections'} label={t('viewAll')} />
            </div>
          </section>
        </div>
      ))}
    </div>
  )
}


export function ProductRow({ sectionKey, onSelect, onAdd }: RowProps & { sectionKey: string }) {
  return <ProductRows onlyKey={sectionKey} onSelect={onSelect} onAdd={onAdd} />
}

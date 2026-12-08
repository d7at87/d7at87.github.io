import { useSite } from '../../cms/store'
import { useMediaURL } from '../../cms/media'
import { categoryHref } from '../../catalog'
import ProductImage from '../ProductImage'
import type { Product } from '../../cms/types'
import { productCategoryIds } from '../../cms/product'
import { RamCard, RamLayout, RamTitle, RamViewAll, useStoreSection } from './RamParts'

const BADGES = ['ORIENTAL', 'WOODY', 'FRESH', 'SPICY']

function TileImage({ image, sample }: { image?: string; sample?: Product }) {
  const url = useMediaURL(image)
  if (url) return <img src={url} alt="" className="h-full w-full object-contain" />
  if (sample) return <ProductImage p={sample} className="max-h-full w-auto" />
  return null
}

interface FeaturedProps {
  onSelect?: (p: Product) => void
  onAdd?: (id: string) => void
}

export default function FeaturedCollections({ onSelect, onAdd }: FeaturedProps) {
  const { data, t, L } = useSite()
  const { visible, mode } = useStoreSection('featured', 'rail')
  const meta = data.settings.sectionOverrides?.featured ?? {}
  const empty = { ar: '', he: '' }
  const cats = data.categories
  const featuredProducts = data.products.filter((p) => !p.hidden && p.placements?.includes('featured')).slice(0, 12)
  if (!visible || (cats.length === 0 && featuredProducts.length === 0)) return null

  interface FeaturedTile {
    key: string
    title: string
    badge: string
    href: string
    image?: string
    sample?: Product
  }

  const explicitlySelected = Array.isArray(data.settings.featuredCategoryIds)
  const selectedCats = explicitlySelected
    ? (data.settings.featuredCategoryIds ?? [])
        .map((id) => cats.find((c) => c.id === id))
        .filter((c): c is (typeof cats)[number] => Boolean(c))
    : cats.slice(0, 4)

  const tiles: FeaturedTile[] = selectedCats.map((cat, i) => ({
    key: cat.id,
    title: L(cat.featuredTitle ?? { ar: '', he: '' }) || L(cat.name),
    badge: cat.featuredBadge || BADGES[i % BADGES.length] || 'ASHOUR',
    href: categoryHref(cat.id),
    image: cat.image,
    sample: data.products.find((p) => !p.hidden && productCategoryIds(p).includes(cat.id)),
  }))

  // الاختيار التلقائي القديم يظهر بلاط «الأكثر مبيعاً»؛ الاختيار الصريح يعرض ما اختاره المدير فقط.
  if (!explicitlySelected) {
    const best = data.products.find((p) => !p.hidden && p.isBestSeller) ?? data.products.find((p) => !p.hidden)
    if (best) {
      tiles.push({
        key: 'best',
        title: t('bestSellers'),
        badge: 'BEST',
        href: '#/collections/best',
        image: undefined,
        sample: best,
      })
    }
  }

  return (
    <section className="rm bg-white py-12 lg:py-14">
      <div className="rm-container">
        <RamTitle title={L(meta.title ?? empty) || t('featured')} sub={L(meta.subtitle ?? empty) || t('featuredSub')} />

        <div className={`mt-8 ${mode === 'grid' ? 'rm-grid-4' : 'rm-scroll-x'}`}>
          {tiles.map((tile) => (
            <a
              key={tile.key}
              href={tile.href}
              className={`group relative block aspect-square overflow-hidden border border-black/[0.06] bg-[#f8f5f3] ${
                mode === 'grid' ? 'w-full' : 'w-[min(42vw,10rem)] shrink-0'
              }`}
            >
              <div className="absolute inset-0 flex items-center justify-center p-8 transition duration-500 group-hover:scale-[1.04]">
                <TileImage image={tile.image} sample={tile.sample} />
              </div>
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent"
                aria-hidden="true"
              />
              <span className="rm-badge rm-badge-sale absolute end-3 top-3 z-10">{tile.badge}</span>
              <h3 className="absolute inset-x-4 bottom-4 z-10 text-start text-[clamp(1.05rem,2.2vw,1.25rem)] font-bold leading-tight text-white">
                {tile.title}
              </h3>
            </a>
          ))}
        </div>

        <RamViewAll href={meta.href || '#/collections'} label={L(meta.viewAllLabel ?? empty) || t('viewAll')} />

        {featuredProducts.length > 0 && onSelect && onAdd && (
          <div className="mt-10 border-t border-[color:var(--rm-border)] pt-8">
            <RamTitle title={t('featuredProducts')} sub={t('featuredProductsSub')} />
            <div className="mt-8">
              <RamLayout mode={mode}>
                {featuredProducts.map((p) => (
                  <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} />
                ))}
              </RamLayout>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

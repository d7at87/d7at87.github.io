import { useSite } from '../../cms/store'
import { useMediaURL } from '../../cms/media'
import type { Product } from '../../cms/types'
import { PRICE_RANGES, priceHref } from '../../catalog'
import ProductImage from '../ProductImage'
import { RamTitle, useStoreSection } from './RamParts'


function PriceTileImage({ image, sample }: { image?: string; sample?: Product }) {
  const url = useMediaURL(image)
  if (url) return <img src={url} alt="" className="h-full w-full object-contain" />
  if (sample) return <ProductImage p={sample} className="max-h-full w-auto" />
  return null
}

export default function ShopByPrice() {
  const { data, t, L } = useSite()
  const { visible, mode } = useStoreSection('price', 'rail')
  const products = data.products.filter((p) => !p.hidden)
  const overrides = data.settings.priceTiles ?? {}
  const priceRanges = PRICE_RANGES.filter((range) => overrides[range.id]?.visible !== false)
  if (!visible || priceRanges.length === 0) return null

  return (
    <section className="rm bg-white py-12 lg:py-14">
      <div className="rm-container">
        <RamTitle title={t('shopByPrice')} />

        <div className={`mt-8 ${mode === 'grid' ? 'rm-grid-4' : 'rm-scroll-x'}`}>
          {priceRanges.map((range, i) => {
            const custom = overrides[range.id] ?? {}
            const sample = products.find(range.test) ?? products[i % Math.max(products.length, 1)]
            const title = custom.title ? L(custom.title) : t(range.labelKey)
            return (
              <a
                key={range.id}
                href={priceHref(range.id)}
                className={`group relative block aspect-square overflow-hidden border border-black/[0.06] bg-[#f8f5f3] ${
                  mode === 'grid' ? 'w-full' : 'w-[min(40vw,9.5rem)] shrink-0'
                }`}
              >
                <div className="absolute inset-0 flex items-center justify-center p-10 transition duration-500 group-hover:scale-[1.04]">
                  <PriceTileImage image={custom.image} sample={sample} />
                </div>
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent"
                  aria-hidden="true"
                />
                <h3 className="absolute inset-x-4 bottom-4 z-10 text-start text-[clamp(1.05rem,2.2vw,1.25rem)] font-bold leading-tight text-white">
                  {title}
                </h3>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}

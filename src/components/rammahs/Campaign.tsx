import { useSite } from '../../cms/store'
import type { Product } from '../../cms/types'
import { hasExplicitPlacements } from '../../cms/product'
import { RamCard, RamLayout, RamViewAll, useStoreSection } from './RamParts'

export default function CampaignProducts({
  onSelect,
  onAdd,
}: {
  onSelect: (p: Product) => void
  onAdd: (id: string) => void
}) {
  const { t, data } = useSite()
  const { visible: sectionVisible, mode } = useStoreSection('blackFriday', 'grid')
  const visibleProducts = data.products.filter((p) => !p.hidden)
  const assigned = visibleProducts.filter((p) => p.placements?.includes('blackFriday'))
  const autoPool = visibleProducts.filter((p) => !hasExplicitPlacements(p))
  const items = assigned.length > 0 ? assigned : autoPool.length === visibleProducts.length ? visibleProducts.slice(0, 12) : []
  const visible = items.length > 0 ? items.slice(0, 12) : []
  if (!sectionVisible || visible.length === 0) return null

  return (
    <section className="rm bg-white pb-12 pt-8 lg:pb-16 lg:pt-10">
      <div className="rm-container">
        <h2 className="rm-heading text-start text-[clamp(1.25rem,2.5vw,1.75rem)] font-bold leading-tight text-[#1c1c1c]">
          {t('blackFriday')}
        </h2>
        <div className="mt-7">
          <RamLayout mode={mode}>
            {visible.map((p) => (
              <RamCard key={p.id} perfume={p} onSelect={onSelect} onAdd={onAdd} badge={t('blackFriday')} />
            ))}
          </RamLayout>
        </div>
        <RamViewAll href="#/price/sale" label={t('viewAll')} />
      </div>
    </section>
  )
}

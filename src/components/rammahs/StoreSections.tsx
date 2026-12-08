import type { Product } from '../../cms/types'
import { useSite } from '../../cms/store'
import { orderedSectionKeys, PRODUCT_SECTION_KEYS } from '../../cms/sections'
import CampaignProducts from './Campaign'
import BrandSlider from './BrandSlider'
import FeaturedCollections from './FeaturedCollections'
import ShopByPrice from './ShopByPrice'
import { OnSaleRow, ProductRow } from './ProductRows'

interface Props {
  onSelect: (p: Product) => void
  onAdd: (id: string) => void
}

const PRODUCT_KEYS = new Set<string>(PRODUCT_SECTION_KEYS)

/** كل أقسام المتجر بعد الريلز بترتيب لوحة التحكم. */
export default function StoreSections({ onSelect, onAdd }: Props) {
  const { data } = useSite()
  const customKeys = (data.settings.customSections ?? []).map((sec) => sec.key)
  const customSet = new Set(customKeys)
  const ordered = orderedSectionKeys(data.settings.sectionOrder, customKeys, false)

  const renderSection = (key: string) => {
    if (key === 'blackFriday') return <CampaignProducts key={key} onSelect={onSelect} onAdd={onAdd} />
    if (key === 'brands') return <BrandSlider key={key} />
    if (key === 'onSale') return <OnSaleRow key={key} onSelect={onSelect} onAdd={onAdd} />
    if (key === 'featured') {
      return (
        <div key={key} id="maison" className="scroll-mt-20">
          <FeaturedCollections onSelect={onSelect} onAdd={onAdd} />
        </div>
      )
    }
    if (key === 'price') return <ShopByPrice key={key} />
    if (PRODUCT_KEYS.has(key) || customSet.has(key)) return <ProductRow key={key} sectionKey={key} onSelect={onSelect} onAdd={onAdd} />
    return null
  }

  return <>{ordered.map(renderSection)}</>
}

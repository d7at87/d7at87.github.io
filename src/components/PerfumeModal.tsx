import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Droplets, Flower2, Gem, Minus, Mountain, Plus, ShoppingBag, X } from 'lucide-react'
import type { Product } from '../cms/types'
import { useSite } from '../cms/store'
import { productCategoryIds, productSizes } from '../cms/product'
import ProductGallery from './ProductGallery'

interface Props {
  perfume: Product | null
  onClose: () => void
  onAdd: (id: string, qty: number, sizeId?: string) => void
}

export default function PerfumeModal({ perfume, onClose, onAdd }: Props) {
  const { t, L, formatPrice, catName, lang } = useSite()
  const [qty, setQty] = useState(1)
  const [selectedSizeId, setSelectedSizeId] = useState<string | undefined>(undefined)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    document.body.style.overflow = perfume ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [perfume])

  useEffect(() => {
    setQty(1)
  }, [perfume?.id])

  const sizes = perfume ? productSizes(perfume) : []
  useEffect(() => {
    setSelectedSizeId(
      perfume ? (productSizes(perfume).find((s) => !s.soldOut)?.id ?? productSizes(perfume)[0]?.id) : undefined,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfume?.id, perfume?.sizes?.length])

  const selectedSize = sizes.find((s) => s.id === selectedSizeId) ?? sizes[0]
  const currentPrice = selectedSize?.priceNum ?? perfume?.priceNum ?? 0
  const currentOldPrice = selectedSize ? selectedSize.oldPriceNum : perfume?.oldPriceNum
  const currentSoldOut = Boolean(perfume?.soldOut || selectedSize?.soldOut)

  const isPerfume = perfume?.kind !== 'other'
  const rows = perfume && isPerfume
    ? [
        { title: t('top'), icon: Droplets, items: perfume.notes[lang].top },
        { title: t('heart'), icon: Flower2, items: perfume.notes[lang].heart },
        { title: t('base'), icon: Mountain, items: perfume.notes[lang].base },
      ].filter((row) => row.items.length > 0)
    : []
  const catIds = perfume ? productCategoryIds(perfume) : []

  return (
    <AnimatePresence>
      {perfume && (
        <motion.div
          key="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-ink-950/60 p-3 backdrop-blur-sm sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-4xl overflow-hidden border border-ink-950/10 bg-ivory-50 shadow-2xl"
          >
            <div
              className="pointer-events-none absolute -top-32 -start-32 size-96 rounded-full opacity-20 blur-[120px]"
              style={{ background: perfume.colors.accent }}
            />
            <button
              onClick={onClose}
              aria-label="close"
              className="absolute top-4 end-4 z-10 grid size-10 place-items-center bg-white text-ink-700 ring-1 ring-ink-950/15 transition hover:bg-ink-950 hover:text-ivory-50"
            >
              <X size={18} />
            </button>

            <div className="grid md:grid-cols-2">
              <div className="relative flex w-full items-center justify-center bg-gradient-to-b from-ivory-100 to-ivory-50 p-6 sm:p-10">
                <div className="flex w-full max-w-[17rem] items-center justify-center">
                  <ProductGallery perfume={perfume} className="h-[34vh] md:h-[24rem]" />
                </div>
              </div>

              <div className="p-8">
                <div className="flex flex-wrap items-center gap-2">
                  {catIds.map((cid) => (
                    <span key={cid} className="bg-ink-950 px-3 py-1 text-[11px] font-bold tracking-widest text-ivory-50">
                      {catName(cid)}
                    </span>
                  ))}
                  <span className="px-3 py-1 text-[11px] text-ink-700 ring-1 ring-ink-950/15">{perfume.brand}</span>
                  {isPerfume && L(perfume.longevity) && (
                    <span className="px-3 py-1 text-[11px] text-ink-700 ring-1 ring-ink-950/15">{L(perfume.longevity)}</span>
                  )}
                </div>

                <h3 className="mt-4 font-royal text-4xl font-bold text-ink-950">{L(perfume.name)}</h3>
                <p className="eyebrow mt-1 text-ink-500">{perfume.latin}</p>
                <p className="mt-4 text-sm leading-7 text-ink-700/75">{L(perfume.description)}</p>

                <div className={rows.length ? 'mt-6 space-y-3' : 'hidden'}>
                  {rows.map((row, i) => (
                    <motion.div
                      key={row.title}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.08 }}
                      className="flex items-start gap-3 bg-white p-3 ring-1 ring-ink-950/10"
                    >
                      <span className="grid size-10 shrink-0 place-items-center bg-ink-950/[0.04] text-gold-600 ring-1 ring-ink-950/10">
                        <row.icon size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink-950">{row.title}</p>
                        <p className="text-xs text-ink-700/60">{row.items.join(' · ')}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className={`mt-6 flex items-center justify-between border-t hairline pt-5 ${isPerfume ? '' : 'justify-end'}`}>
                  {isPerfume && (
                    <div>
                      <p className="eyebrow mb-1 text-ink-500">{t('intensity')}</p>
                      <span className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Gem
                            key={i}
                            size={14}
                            className={i < perfume.intensity ? 'fill-gold-500/70 text-gold-600' : 'text-ink-950/15'}
                          />
                        ))}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline gap-2">
                    {currentOldPrice && (
                      <span className="text-sm text-ink-500/70 line-through">{formatPrice(currentOldPrice)}</span>
                    )}
                    <span className="font-royal text-3xl font-bold text-ink-950">{formatPrice(currentPrice)}</span>
                  </div>
                </div>

                {sizes.length > 0 && (
                  <div className="mt-5">
                    <p className="eyebrow mb-2 text-ink-500">اختر الحجم</p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((size) => (
                        <button
                          key={size.id}
                          type="button"
                          disabled={size.soldOut}
                          onClick={() => setSelectedSizeId(size.id)}
                          className={`border px-3 py-1.5 text-xs font-bold transition ${
                            selectedSize?.id === size.id
                              ? 'border-ink-950 bg-ink-950 text-ivory-50'
                              : 'border-ink-950/15 text-ink-700 hover:border-gold-500'
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {size.label}
                          {size.priceNum != null && <span className="ms-1 text-[10px] font-normal opacity-70">{formatPrice(size.priceNum)}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-white p-1.5 ring-1 ring-ink-950/15">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      aria-label="minus"
                      className="grid size-8 place-items-center text-ink-700 transition hover:bg-ink-950/5"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="min-w-6 text-center font-bold text-ink-950">{qty.toLocaleString('ar-EG')}</span>
                    <button
                      onClick={() => setQty(Math.min(9, qty + 1))}
                      aria-label="plus"
                      className="grid size-8 place-items-center text-ink-700 transition hover:bg-ink-950/5"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    onClick={() => onAdd(perfume.id, qty, selectedSize?.id)}
                    disabled={currentSoldOut}
                    className="flex flex-1 items-center justify-center gap-2 bg-ink-950 py-3.5 text-sm font-bold tracking-wide text-ivory-50 transition hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShoppingBag size={17} /> {t('addToCart')}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

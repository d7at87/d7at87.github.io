import { useEffect, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '../cms/types'
import { useMediaURL } from '../cms/media'
import { useSite } from '../cms/store'
import { productImages } from '../cms/product'
import BottleSVG from './BottleSVG'
import TiltGallery from './TiltGallery'

function GalleryImage({ refId }: { refId: string }) {
  const url = useMediaURL(refId)
  if (!url) {
    return <span className="block size-20 animate-pulse rounded-full bg-ink-950/5" aria-hidden="true" />
  }
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      className="max-h-full max-w-full select-none object-contain drop-shadow-2xl"
    />
  )
}

function GalleryThumb({ refId, active, onClick }: { refId: string; active: boolean; onClick: () => void }) {
  const url = useMediaURL(refId)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label="صورة المنتج"
      className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-sm bg-ivory-100 ring-1 transition ${
        active ? 'ring-2 ring-gold-500' : 'ring-ink-950/10 hover:ring-gold-500/60'
      }`}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="block h-full w-full bg-ivory-100" />
      )}
      {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gold-500" />}
    </button>
  )
}

const variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 56 : -56 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir >= 0 ? -56 : 56 }),
}

interface Props {
  perfume: Product
  /** ارتفاع منطقة الصورة — الباقي (المصغرات) تحتها */
  className?: string
}

/** معرض صور المنتج: تنقّل بالأسهم أو السحب أو المصغرات. */
export default function ProductGallery({ perfume, className }: Props) {
  const { data } = useSite()
  const refs = productImages(perfume)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)

  useEffect(() => {
    setIndex(0)
    setDir(1)
  }, [perfume.id, refs.length])

  if (refs.length === 0) {
    return <BottleSVG variant={perfume.variant} accent={perfume.colors.accent} liquid={perfume.colors.liquid} className={className} />
  }

  if (data.settings.productGallery === 'tilt') {
    return (
      <TiltGallery
        key={perfume.id}
        images={refs}
        title="صور المنتج"
        fit="contain"
      />
    )
  }

  const safe = Math.min(index, refs.length - 1)
  const go = (next: number) => {
    if (refs.length < 2) return
    setDir(next > safe ? 1 : -1)
    setIndex((next + refs.length) % refs.length)
  }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -36) go(safe + 1)
    else if (info.offset.x > 36) go(safe - 1)
  }

  return (
    <div className="flex w-full flex-col items-center">
      <div className={`relative flex w-full items-center justify-center overflow-hidden ${className ?? ''}`}>
        <AnimatePresence initial={false} custom={dir} mode="wait">
          <motion.div
            key={refs[safe]}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            drag={refs.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.16}
            onDragEnd={onDragEnd}
            className="flex h-full w-full cursor-grab items-center justify-center active:cursor-grabbing"
          >
            <GalleryImage refId={refs[safe]} />
          </motion.div>
        </AnimatePresence>

        {refs.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                go(safe - 1)
              }}
              aria-label="الصورة السابقة"
              className="absolute start-0 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink-800 shadow ring-1 ring-ink-950/10 backdrop-blur transition hover:bg-ink-950 hover:text-ivory-50"
            >
              <ChevronLeft size={17} className="rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                go(safe + 1)
              }}
              aria-label="الصورة التالية"
              className="absolute end-0 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink-800 shadow ring-1 ring-ink-950/10 backdrop-blur transition hover:bg-ink-950 hover:text-ivory-50"
            >
              <ChevronRight size={17} className="rtl:rotate-180" />
            </button>
            <span className="absolute bottom-1 start-1/2 -translate-x-1/2 rounded-full bg-ink-950/65 px-2 py-0.5 text-[10px] font-bold text-ivory-50">
              {(safe + 1).toLocaleString('ar-EG')} / {refs.length.toLocaleString('ar-EG')}
            </span>
          </>
        )}
      </div>

      {refs.length > 1 && (
        <div className="mt-3 flex max-w-full gap-1.5 overflow-x-auto pb-1">
          {refs.map((ref, i) => (
            <GalleryThumb key={ref} refId={ref} active={i === safe} onClick={() => go(i)} />
          ))}
        </div>
      )}
    </div>
  )
}

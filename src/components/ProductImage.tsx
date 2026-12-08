import type { Product } from '../cms/types'
import { useMediaURL } from '../cms/media'
import BottleSVG from './BottleSVG'

interface Props {
  p: Product
  className?: string
  /** تجاوز إعداد المنتج: contain = الصورة كاملة، cover = ملء المربع */
  fit?: 'contain' | 'cover'
}

/** Product visual: uploaded photo when present, procedural bottle otherwise. */
export default function ProductImage({ p, className, fit }: Props) {
  const url = useMediaURL(p.image)
  const scale = p.imageScale ?? 1
  const objectFit = fit ?? p.imageFit ?? 'contain'
  if (url) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        className={`${className ?? ''} ${objectFit === 'cover' ? 'object-cover' : 'object-contain'}`}
        style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}
      />
    )
  }
  return <BottleSVG variant={p.variant} accent={p.colors.accent} liquid={p.colors.liquid} className={className} />
}

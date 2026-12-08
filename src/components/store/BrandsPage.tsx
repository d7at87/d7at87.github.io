import { useSite } from '../../cms/store'
import { useMediaURL } from '../../cms/media'
import { brandHref } from '../../catalog'
import { lb } from '../../cms/labels'

function BrandTile({ brand, logo, count }: { brand: string; logo?: string; count: number }) {
  const url = useMediaURL(logo)
  return (
    <a
      href={brandHref(brand)}
      className="group relative block aspect-square overflow-hidden border border-black/[0.06] bg-[#f8f5f3] p-6 transition hover:-translate-y-1 hover:shadow-lg"
    >
      <span className="absolute end-3 top-3 rounded bg-white/85 px-2 py-1 text-[10px] font-bold text-ink-600">
        {count.toLocaleString('ar-EG')}
      </span>
      <div className="flex h-[62%] w-full items-center justify-center transition duration-500 group-hover:scale-[1.04]">
        {url ? (
          <img src={url} alt={brand} className="h-full w-full object-contain" />
        ) : (
          <span className="rm-heading text-[clamp(2rem,5vw,3.5rem)] leading-none text-[#8b6914]">
            {brand.trim().slice(0, 1)}
          </span>
        )}
      </div>
      <h3 className="absolute inset-x-4 bottom-4 z-10 text-center text-[clamp(1rem,2vw,1.2rem)] font-bold leading-tight text-ink-950">
        {brand}
      </h3>
    </a>
  )
}

/** صفحة كل الماركات. */
export default function BrandsPage() {
  const { data, lang } = useSite()
  const logos = data.settings.brandLogos ?? {}
  const visible = data.products.filter((p) => !p.hidden)
  const brands = data.brands.filter(Boolean)

  return (
    <div className="rm min-h-screen px-6 pb-20 pt-28">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center gap-2 text-[11px] text-[color:var(--rm-muted)]">
          <a href="#/" className="rm-link">
            {lb('backHome', lang)}
          </a>
          <span>/</span>
          <span className="text-ink-950">{lb('allBrands', lang)}</span>
        </div>

        <div className="mt-6 border-b border-[color:var(--rm-border)] pb-8 text-center">
          <p className="rm-eyebrow text-[color:var(--rm-gold)]">{lb('brands', lang)}</p>
          <h1 className="rm-heading mt-3 text-3xl text-ink-950 sm:text-4xl">{lb('allBrands', lang)}</h1>
          <div className="mx-auto mt-4 h-px w-16 bg-[color:var(--rm-gold)]" />
        </div>

        {brands.length === 0 ? (
          <p className="mt-14 text-center text-sm text-[color:var(--rm-muted)]">{lb('noResults', lang)}</p>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {brands.map((b) => (
              <BrandTile key={b} brand={b} logo={logos[b]} count={visible.filter((p) => p.brand === b).length} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

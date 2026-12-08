import { ArrowUp, Facebook, Mail, MapPin } from 'lucide-react'
import { useSite } from '../cms/store'
import { WhatsAppIcon } from './CartDrawer'

export default function Footer() {
  const { t, L, data } = useSite()
  const f = data.content.footer
  const s = data.settings
  const waURL = `https://wa.me/${s.whatsapp}`
  const facebook = s.facebook?.trim() || 'https://www.facebook.com/'

  const shopLinks = [
    { label: t('collection'), href: '#collection' },
    { label: t('newArrivals'), href: '#/collections/new' },
    { label: t('bestSellers'), href: '#/collections/best' },
    { label: t('onSale'), href: '#/price/sale' },
    { label: t('featured'), href: '#maison' },
  ]

  const maisonLinks = [
    { label: t('maison'), href: '#maison' },
    { label: t('shopNow'), href: '#collection' },
    { label: t('contact'), href: '#contact' },
  ]

  return (
    <footer id="contact" className="relative scroll-mt-20 border-t hairline bg-ivory-100/70">
      <div className="mx-auto max-w-7xl px-6 pt-16">
        <div className="grid gap-12 pb-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr]">
          <div>
            <p className="font-royal text-3xl font-bold text-ink-950">{L(s.siteName)}</p>
            <p className="mt-4 max-w-xs text-sm leading-7 text-ink-700/65">{L(f.about)}</p>
            <div className="mt-5 flex gap-3">
              <a
                href={facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="facebook"
                title="Facebook"
                className="grid size-10 place-items-center bg-white text-ink-700 ring-1 ring-ink-950/15 transition hover:bg-ink-950 hover:text-ivory-50"
              >
                <Facebook size={17} />
              </a>
              <a
                href={waURL}
                target="_blank"
                rel="noreferrer"
                aria-label="whatsapp"
                title="WhatsApp"
                className="grid size-10 place-items-center bg-white text-ink-700 ring-1 ring-ink-950/15 transition hover:bg-ink-950 hover:text-ivory-50"
              >
                <WhatsAppIcon className="size-[17px]" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="eyebrow text-ink-950">{t('shopCategories')}</h4>
            <ul className="mt-5 space-y-3">
              {shopLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-sm text-ink-700/70 transition hover:text-gold-600">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="eyebrow text-ink-950">{t('maison')}</h4>
            <ul className="mt-5 space-y-3">
              {maisonLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-sm text-ink-700/70 transition hover:text-gold-600">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="eyebrow text-ink-950">{t('contact')}</h4>
            <ul className="mt-5 space-y-2 text-sm text-ink-700/70">
              <li className="flex items-center gap-2">
                <WhatsAppIcon className="size-4 text-gold-600" />
                <a href={waURL} target="_blank" rel="noreferrer" className="transition hover:text-gold-600" dir="ltr">
                  {s.phone || s.whatsapp}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin size={15} className="mt-0.5 shrink-0 text-gold-600" /> <span>{L(s.address)}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={15} className="text-gold-600" />
                <a href={`mailto:${s.email}`} className="transition hover:text-gold-600" dir="ltr">
                  {s.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t hairline py-6 sm:flex-row">
          <p className="text-xs text-ink-500">{L(f.rights)}</p>
          <div className="flex items-center gap-5 text-xs text-ink-500">
            <a href="#/admin" className="transition hover:text-gold-600">
              {t('admin')}
            </a>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="top"
              className="grid size-9 place-items-center bg-ink-950 text-ivory-50 transition hover:bg-gold-600"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}

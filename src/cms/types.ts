export type Lang = 'ar' | 'he'

export interface LText {
  ar: string
  he: string
}

export interface Notes {
  top: string[]
  heart: string[]
  base: string[]
}

export interface ProductSize {
  id: string
  /** عنوان الحجم، مثال: 75 مل أو 100 مل أو طقم هدية */
  label: string
  /** سعر خاص للحجم؛ إن كان فارغاً يستخدم سعر المنتج */
  priceNum?: number
  /** السعر قبل الخصم للحجم (اختياري) */
  oldPriceNum?: number
  soldOut?: boolean
}

export interface Product {
  id: string
  name: LText
  latin: string
  brand: string
  categoryId: string
  priceNum: number
  oldPriceNum?: number
  isNew?: boolean
  isBestSeller?: boolean
  hidden?: boolean
  soldOut?: boolean
  image?: string
  /** صور إضافية تظهر في معرض نافذة المنتج (الصورة الرئيسية تبقى image) */
  images?: string[]
  /**حجم الصورة داخل مربعها (1 = الحجم الطبيعي، يمكن التكبير/التصغير) */
  imageScale?: number
  /** contain = الصورة كاملة، cover = ملء المربع بلا حواف (قد يُقص) */
  imageFit?: 'contain' | 'cover'
  /** تصنيفات إضافية غير التصنيف الرئيسي */
  categoryIds?: string[]
  /** perfume = عطر (تظهر النوتات)، other = منتج آخر مثل مزيل العرق */
  kind?: 'perfume' | 'other'
  /** الأقسام التي يظهر فيها المنتج في الواجهة — إن كانت فارغة تُستخدم القواعد التلقائية */
  placements?: string[]
  /** أحجام/إصدارات المنتج، مثال: 75 مل، 100 مل، طقم هدية */
  sizes?: ProductSize[]
  description: LText
  notes: { ar: Notes; he: Notes }
  longevity: LText
  intensity: number
  variant: 0 | 1 | 2
  colors: { accent: string; liquid: string }
}

export interface Category {
  id: string
  name: LText
  desc: LText
  color: string
  /** صورة اختيارية تظهر في بلاط «مجموعات مختارة» بدل صورة المنتج */
  image?: string
  /** شارة البلاط في «مجموعات مختارة» (اختياري) */
  featuredBadge?: string
  /** عنوان البلاط في «مجموعات مختارة» إن اختلف عن اسم التصنيف */
  featuredTitle?: LText
}

export interface VideoItem {
  id: string
  title: LText
  src: string
  poster?: string
}

export interface OfferItem extends LText {
  desc: LText
  cta: LText
}

export interface StepItem extends LText {
  desc: LText
}

export interface ServiceItem extends LText {
  desc: LText
  cta: LText
  wa: LText
}

export interface Content {
  hero: { eyebrow: LText; title1: LText; title2: LText; sub: LText; cta1: LText; cta2: LText; scroll: LText }
  families: { eyebrow: LText; title1: LText; title2: LText; discover: LText; unit: LText }
  best: { eyebrow: LText; title1: LText; title2: LText; sub: LText }
  reels: { eyebrow: LText; title1: LText; title2: LText }
  collection: {
    eyebrow: LText
    title1: LText
    title2: LText
    sub: LText
    searchPh: LText
    noRes: LText
    noResSub: LText
    loadMore: LText
    showing: LText
    of: LText
  }
  offers: { eyebrow: LText; title1: LText; title2: LText; items: OfferItem[] }
  maison: {
    eyebrow: LText
    title1: LText
    title2: LText
    sub: LText
    craftTitle: LText
    steps: StepItem[]
    numbers: { value: LText; label: LText }[]
  }
  services: { eyebrow: LText; title1: LText; title2: LText; items: ServiceItem[] }
  promises: { items: { title: LText; desc: LText }[] }
  stats: { items: { title: LText; desc: LText }[] }
  footer: {
    about: LText
    rights: LText
    colServices?: LText
    colMaison?: LText
    colNews?: LText
    terms?: LText
    privacy?: LText
  }
}

export interface CustomSection {
  id: string
  /** مفتاح ثابت يستخدمه المنتجات في placements */
  key: string
  title: LText
  subtitle?: LText
  href?: string
  mode?: 'rail' | 'grid'
  visible?: boolean
}

export interface PriceTile {
  title?: LText
  image?: string
  visible?: boolean
}

export interface PriceRangeSetting extends PriceTile {
  id: string
  /** الحد الأدنى للسعر للنطاقات المخصصة/المعدلة */
  min?: number
  /** الحد الأقصى للسعر؛ غيابه = بلا حد أعلى */
  max?: number
  /** مفتاح ترجمة النطاق القديمة (under100, 100-150, ...) */
  labelKey?: string
}

export interface SectionOverride {
  title?: LText
  subtitle?: LText
  href?: string
  viewAllLabel?: LText
}

export interface PwaSettings {
  appName?: string
  shortName?: string
  description?: string
  icon?: string
  themeColor?: string
  backgroundColor?: string
  display?: 'standalone' | 'fullscreen' | 'minimal-ui' | 'browser'
  orientation?: 'any' | 'portrait' | 'landscape'
  startUrl?: string
  scope?: string
}

export interface Settings {
  siteName: LText
  defaultLang: Lang
  currency: LText
  whatsapp: string
  email: string
  phone: string
  /** رابط صفحة فيسبوك في الفوتر */
  facebook?: string
  address: LText
  announcements: { ar: string[]; he: string[] }
  heroBg: { type: 'video' | 'image'; video: string; image: string }
  fontH: number
  fontB: number
  perPage: number
  pin: string
  /**شعارات الماركات (مفتاحها اسم الماركة) — تظهر في شريط الماركات بدل الحرف */
  brandLogos?: Record<string, string>
  /**إظهار الشريط العلوي المتحرك (الافتراضي true) */
  announcementBarVisible?: boolean
  /**مدة دورة الحركة بالثواني (الأصغر أسرع، الافتراضي 32) */
  announcementSpeed?: number
  /**عرض الأقسام: rail = جانبي، grid = شبكة 4 أعمدة */
  layouts?: Record<string, 'rail' | 'grid'>
  /**إظهار/إخفاء قسم من أقسام المتجر */
  visibility?: Record<string, boolean>
  /**أقسام منتجات مخصصة، بالترتيب؛ key مستخدم في placements */
  customSections?: CustomSection[]
  /**تصنيفات «مجموعات مختارة»: ids مختارة بالترتيب؛ undefined = الاختيار التلقائي */
  featuredCategoryIds?: string[]
  /**تخصيص بلاطات «تسوق حسب السعر» بالمعرف (under100, 100-150, ...) */
  priceTiles?: Record<string, PriceTile>
  /** نطاقات «تسوق حسب السعر» مرتبة؛ undefined = النطاقات الافتراضية */
  priceRanges?: PriceRangeSetting[]
  /**تخصيص الأقسام الموجودة والمخصصة بالمفتاح */
  sectionOverrides?: Record<string, SectionOverride>
  /**ترتيب أقسام المتجر بعد الريلز */
  sectionOrder?: string[]
  /** شكل معرض صور المنتج: default = السلايدر الحالي، tilt = مكدس الصور المائل */
  productGallery?: 'default' | 'tilt'
  /**تخصيص تطبيق الهاتف القابل للتثبيت */
  pwa?: PwaSettings
  promo?: { code: string; pct: number }
  /** عند التفعيل ينشر التعديلات تلقائياً (بعد 3 ثوانٍ خلفي) — لخوارزمية النشر. */
  autoPublish?: boolean
}

export interface SiteData {
  products: Product[]
  categories: Category[]
  brands: string[]
  videos: VideoItem[]
  content: Content
  ui: Record<string, LText>
  settings: Settings
}

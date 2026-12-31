import { StudioRegion, StudioStyles } from './Studio.jsx'
import { colourGroups, colourLabel, moodKey, searchIndex, searchKey } from './data/catalogue'
import { statusesFor } from './data/statuses'
import {
  publicPath,
  categoryBySlug,
  filterLabels,
  mobileDefaults,
  detailLabels,
  questions,
  emailDefaults,
} from './data/website'
import { PageSections, CustomPage } from './PageSections'
import { animate, stagger } from 'animejs'
import { forwardRef, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronDown,
  ChevronLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Filter,
  Gem,
  Images,
  Languages,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  PackageCheck,
  Phone,
  Play,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { categoriesFor, slugifyVietnamese, defaultsFor } from './data/layout'
import { site, sourceSite, tr, localized } from './data/content'
import { language, chinese, changeLanguage, localizedPath, hostedShop } from './data/language'
import { languages, languageTag } from './data/translations'
import { brand, contact } from './data/brand'
import { events, featuredEvent, getEventBySlug, getEventPath } from './data/events'
import { featuredProduct, productProfiles, products, rawProducts } from './data/products'

import { applyLook, lookOf } from './appearance'
import './appearance.css'

const appearance = lookOf(sourceSite)
applyLook(document.documentElement, appearance)

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const home = localized(defaultsFor(sourceSite, 'home'))
const care = localized(defaultsFor(sourceSite, 'care'))
const concierge = localized(defaultsFor(sourceSite, 'concierge'))
const contactPage = localized(defaultsFor(sourceSite, 'contact'))
const eventIndex = localized(defaultsFor(sourceSite, 'event'))
const details = localized(defaultsFor(sourceSite, 'product'))
const SITE_URL = brand.siteUrl
const BRAND_NAME = brand.name
const BRAND_LOGO = site.logo || '/assets/brand/cnp-logo-lockup-v2.png'
const BRAND_SYMBOL = site.logo || '/assets/brand/cnp-symbol-v2.png'
const HOMEPAGE_DEPTH_VIDEO = site.video
const HOMEPAGE_DEPTH_POSTER = site.poster
const DEFAULT_SOCIAL_IMAGE = site.shareImage || featuredProduct.previewImage
const filters = { ...localized({ filters: filterLabels }).filters, ...site.collection.filters }
const mobile = (key) => (site.collection.mobile ?? mobileDefaults).includes(key)
const labels = { ...localized({ labels: detailLabels }).labels, ...details.labels }
const wording = { ...localized(emailDefaults), ...concierge.email }
const personalized = (value) => value.replaceAll('{name}', () => BRAND_NAME)
const availability = new Map(
  statusesFor(sourceSite).map(({ id, vi, en }) => [
    id,
    language === 'en' && en && !sourceSite.translations?.some(([s, v]) => s === vi && v) ? en : tr(vi),
  ]),
)
function Availability({ product }) {
  const label = availability.get(product.status)
  return label ? <span className="stock-note">{label}</span> : null
}
const ALL_FILTER = 'all'
const collator = new Intl.Collator(brand.language, { sensitivity: 'base' })
const CONTACT_HREF = contact.zalo || `mailto:${contact.email}`
const CONTACT_LINK_PROPS = contact.zalo ? { target: '_blank', rel: 'noreferrer' } : {}
const CONTACT_ACTION_LABEL = contact.zalo ? tr('Tư vấn riêng') : tr('Yêu cầu tư vấn riêng')
const ContactIcon = contact.zalo ? MessageCircle : Mail
const EVENT_GALLERY_BATCH_SIZE = 48
const catalog = categoriesFor(sourceSite, products).map(({ name, children, ...guide }) => ({
  name,
  children,
  ...localized(guide),
}))
const COMPLEMENT_CATEGORY_ORDER = catalog.map((c) => c.name)
const MATCH_SLOT_LABELS = Object.fromEntries(catalog.map((c) => [c.name, c.label || tr(c.name)]))
const CATEGORY_GUIDES = Object.fromEntries(
  catalog.filter((c) => c.title || c.text || c.points.length).map((c) => [c.name, c]),
)
const TRUST_PROCESS_STEPS = [
  ['01', tr('Xem'), tr('Ảnh thật và video tự phát.')],
  ['02', tr('Chọn'), tr('Theo sắc ngọc, dáng đeo, phong cách.')],
  ['03', tr('Phối'), tr('Gợi ý món đi cùng nếu cần.')],
  ['04', tr('Xác nhận'), tr('Ảnh cận trước khi gửi.')],
]
const getCategorySortRank = (category) => {
  const index = COMPLEMENT_CATEGORY_ORDER.indexOf(category)
  return index === -1 ? 99 : index
}

const sortCategories = (categories) =>
  [...categories].sort((first, second) => {
    const rankDelta = getCategorySortRank(first) - getCategorySortRank(second)

    return rankDelta || collator.compare(first, second)
  })

const getCategoryPath = (category) =>
  !category || category === ALL_FILTER ? '/collection' : `/collection/${slugifyVietnamese(category)}`

const getCategoryFromSlug = (slug) => {
  const normalizedSlug = slugifyVietnamese(slug)
  return categoryBySlug(catalog, normalizedSlug)?.name
}

const uniqueProfileValues = (items, selector, { exclude = [] } = {}) => {
  const excluded = new Set(exclude)
  return Array.from(
    new Set(
      items
        .flatMap((product) => {
          const value = selector(getProductProfile(product))
          return Array.isArray(value) ? value : [value]
        })
        .filter((value) => value && !excluded.has(value)),
    ),
  ).sort(collator.compare)
}

const prefersReducedMotion = () => appearance.motion === 'calm' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

const getMediaKey = (media) => `${media.type}:${media.src}`

const getProductById = (id) => products.find((product) => product.id === id)

const inquiryBody = (product, preferences = {}) =>
  [
    personalized(wording.greeting),
    product && [product.name, product.id].join(' · '),
    ...Object.entries(preferences).map(([name, answer]) => name + ': ' + answer),
    personalized(wording.request),
  ]
    .filter(Boolean)
    .join('\n')
const getProductInquiryHref = (product, preferences) => {
  const subject = [personalized(wording.subject), product?.name].filter(Boolean).join(' - ')
  const body = inquiryBody(product, preferences)
  return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

const getProductProfile = (product) =>
  productProfiles[product?.id] || {
    color: product?.category || 'ngọc',
    metal: 'không rõ',
    mood: [],
    occasion: [],
    placement: product?.category || 'other',
    weight: 'vừa',
  }

const getCategorySlotLabel = (category) => MATCH_SLOT_LABELS[category] || category

const getPlacementLabel = (product) => getCategorySlotLabel(product?.category || '')

const getSharedValues = (first = [], second = []) => first.filter((value) => second.includes(value))

const getMatchSignals = (baseProduct, candidate) => {
  const baseProfile = getProductProfile(baseProduct)
  const candidateProfile = getProductProfile(candidate)
  const signals = []
  const sharedMood = getSharedValues(candidateProfile.mood, baseProfile.mood)
  const sharedOccasion = getSharedValues(candidateProfile.occasion, baseProfile.occasion)

  if (baseProfile.color === candidateProfile.color) {
    signals.push({ label: tr('Sắc ngọc'), value: tr('Cùng tông {0}', tr(candidateProfile.color)) })
  }

  if (baseProfile.metal !== 'không rõ' && baseProfile.metal === candidateProfile.metal) {
    signals.push({ label: tr('Chi tiết'), value: tr('Cùng ánh {0}', tr(candidateProfile.metal)) })
  }

  if (baseProfile.placement !== candidateProfile.placement) {
    signals.push({ label: tr('Vị trí'), value: getPlacementLabel(candidate) })
  }

  if (sharedMood[0]) {
    signals.push({ label: tr('Cảm giác'), value: tr(sharedMood[0]) })
  }

  if (sharedOccasion[0]) {
    signals.push({ label: tr('Dịp dùng'), value: tr(sharedOccasion[0]) })
  }

  return signals
}

const getMatchReason = (baseProduct, candidate) => {
  const signals = getMatchSignals(baseProduct, candidate)
  const reason = signals
    .slice(0, 2)
    .map((signal) => signal.value)
    .join(' · ')

  return reason || tr('Tạo điểm nhấn ở {0}', getPlacementLabel(candidate).toLowerCase())
}

const getMatchScore = (baseProduct, candidate) => {
  if (!baseProduct || !candidate || baseProduct.id === candidate.id) return -1

  const baseProfile = getProductProfile(baseProduct)
  const candidateProfile = getProductProfile(candidate)
  const sharedMoodCount = getSharedValues(candidateProfile.mood, baseProfile.mood).length
  const sharedOccasionCount = getSharedValues(candidateProfile.occasion, baseProfile.occasion).length
  const complementsPlacement = baseProfile.placement !== candidateProfile.placement
  const balancesWeight =
    (baseProfile.weight === 'nổi' && candidateProfile.weight !== 'nổi') ||
    (candidateProfile.weight === 'nổi' && baseProfile.weight !== 'nổi')
  let score = 0

  if (baseProduct.category !== candidate.category) score += 4
  if (complementsPlacement) score += 3
  if (baseProfile.color === candidateProfile.color) score += 5
  if (baseProfile.metal !== 'không rõ' && baseProfile.metal === candidateProfile.metal) score += 3
  if (baseProfile.weight === candidateProfile.weight) score += 1
  if (balancesWeight) score += 2
  score += sharedMoodCount * 2
  score += sharedOccasionCount * 1.4

  return score
}

const getMatchedProducts = (baseProduct, limit = 4) => {
  const usedCategories = new Set()
  const candidates = products
    .filter((candidate) => candidate.id !== baseProduct?.id)
    .map((candidate) => ({
      product: candidate,
      score: getMatchScore(baseProduct, candidate),
      reason: getMatchReason(baseProduct, candidate),
      signals: getMatchSignals(baseProduct, candidate),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        COMPLEMENT_CATEGORY_ORDER.indexOf(a.product.category) -
          COMPLEMENT_CATEGORY_ORDER.indexOf(b.product.category) ||
        collator.compare(a.product.name, b.product.name),
    )

  const picked = candidates.filter((item) => {
    if (item.product.category === baseProduct?.category) return false
    if (usedCategories.has(item.product.category)) return false
    usedCategories.add(item.product.category)
    return true
  })

  const selected = baseProduct.relatedIds
    .map((id) => candidates.find((c) => c.product.id === id))
    .filter(Boolean)
  return [...new Set([...selected, ...picked, ...candidates])].slice(0, Math.max(limit, selected.length))
}

const getOptimizedImageSrc = (src = '', width = 1200) => {
  if (!/\/assets\/product-gallery\/images\/cnp-products\/cnp-\d+-\d+\.jpg$/i.test(src)) return ''
  return src
    .replace('/assets/product-gallery/images/', `/assets/product-gallery/optimized/${width}/`)
    .replace(/\.(png|jpe?g)$/i, '.avif')
}

const getOptimizedImageSrcSet = (src = '') => {
  const small = getOptimizedImageSrc(src, 720)
  const large = getOptimizedImageSrc(src, 1200)
  return small && large ? `${small} 720w, ${large} 1200w` : ''
}

const toAbsoluteUrl = (path = '') => {
  if (!path) return `${SITE_URL}/`
  return path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

const getRoutePath = (route) => {
  if (route.name.startsWith('page-')) return site.menu.find((m) => m.route === route.name).path
  if (route.name === 'home') return '/'
  if (route.name === 'collection') return getCategoryPath(route.category)
  if (route.name === 'concierge') return '/concierge'
  if (route.name === 'events') return '/event'
  if (route.name === 'event' && route.slug) return `/event/${route.slug}`
  if (route.name === 'care') return '/care'
  if (route.name === 'about') return '/about'
  if (route.name === 'contact') return '/contact'
  if (route.name === 'product' && route.id) return `/product/${route.id}`
  return '/404'
}

const getRouteSeo = (route, product, event = featuredEvent) => {
  if (route.name.startsWith('page-')) {
    const page = site[route.name]
    return {
      title: page.title + ' | ' + BRAND_NAME,
      description: page.intro || page.title,
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: page.title,
    }
  }
  if (route.name === 'collection') {
    const category = tr(route.category)
    return {
      title: category
        ? tr('{0} ngọc | {1}', category, BRAND_NAME)
        : tr('Bộ sưu tập trang sức ngọc | {0}', BRAND_NAME),
      description: category
        ? tr(
            'Khám phá các thiết kế {0} ngọc của {1} với ảnh thật, video, chất liệu và gợi ý phối món thanh lịch.',
            category.toLowerCase(),
            BRAND_NAME,
          )
        : tr(
            'Khám phá bộ sưu tập trang sức ngọc được chọn lọc theo sắc ngọc, dáng đeo và cảm giác khi lên người của {0}.',
            BRAND_NAME,
          ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: category
        ? tr('{0} ngọc {1}', category, BRAND_NAME)
        : tr('Bộ sưu tập trang sức ngọc {0}', BRAND_NAME),
    }
  }

  if (route.name === 'product' && product) {
    return {
      title: `${product.name} | ${BRAND_NAME}`,
      description: tr(
        '{0} Xem ảnh thật, chất liệu, ý nghĩa, gợi ý phối món và hướng dẫn bảo quản trước khi yêu cầu tư vấn riêng.',
        product.shortDescription,
      ),
      image: product.previewImage,
      imageAlt: product.name,
    }
  }

  if (route.name === 'concierge') {
    return {
      title: tr('Tư vấn riêng | {0}', BRAND_NAME),
      description: tr(
        'Yêu cầu tư vấn riêng để {0} gợi ý thiết kế ngọc theo dáng đeo, phong cách và món muốn phối cùng.',
        BRAND_NAME,
      ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: tr('Tư vấn chọn trang sức ngọc {0}', BRAND_NAME),
    }
  }

  if (route.name === 'events') {
    return {
      title: tr('Sự kiện | {0}', BRAND_NAME),
      description: tr(
        'Những buổi gặp riêng của {0}: ảnh thật, không khí sự kiện và khoảnh khắc khách thử trang sức ngọc trực tiếp.',
        BRAND_NAME,
      ),
      image: event?.coverPhoto?.src || DEFAULT_SOCIAL_IMAGE,
      imageAlt: tr('Sự kiện {0}', BRAND_NAME),
    }
  }

  if (route.name === 'event' && event) {
    return {
      title: `${event.shortTitle || event.title} | ${BRAND_NAME}`,
      description: tr(
        'Xem {0} khoảnh khắc thật từ {1}: khách xem ngọc, thử dáng đeo và tư vấn trực tiếp.',
        event.totalPhotos,
        event.sourceLabel || event.title,
      ),
      image: event.coverPhoto?.src || event.previewPhotos?.[0]?.src || DEFAULT_SOCIAL_IMAGE,
      imageAlt: event.coverPhoto?.alt || event.title,
    }
  }

  if (route.name === 'care') {
    return {
      title: tr('Chăm sóc và kiểm tra ngọc | {0}', BRAND_NAME),
      description: tr(
        'Cách {0} xác nhận ảnh, video, tình trạng thiết kế, đóng gói và hướng dẫn bảo quản trang sức ngọc.',
        BRAND_NAME,
      ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: tr('Kiểm tra và chăm sóc trang sức ngọc {0}', BRAND_NAME),
    }
  }

  if (route.name === 'about') {
    return {
      title: tr('Câu chuyện {0} | Chọn ngọc có cảm giác riêng', BRAND_NAME),
      description: tr(
        'Tìm hiểu cách {0} chọn trang sức ngọc theo màu sắc, dáng đeo, độ bóng và cảm giác khi sử dụng.',
        BRAND_NAME,
      ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: tr('Câu chuyện {0}', BRAND_NAME),
    }
  }

  if (route.name === 'contact') {
    return {
      title: tr('Liên hệ tư vấn | {0}', BRAND_NAME),
      description: tr(
        'Liên hệ {0} để xem thêm ảnh thật, chất liệu, kích thước, dáng đeo và tình trạng từng thiết kế trước khi yêu cầu tư vấn.',
        BRAND_NAME,
      ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: tr('Liên hệ {0}', BRAND_NAME),
    }
  }

  if (route.name === 'notfound') {
    return {
      title: tr('Không tìm thấy trang | {0}', BRAND_NAME),
      description: tr(
        'Trang bạn đang tìm không tồn tại. Quay lại trang chủ hoặc xem bộ sưu tập hiện có của {0}.',
        BRAND_NAME,
      ),
      image: DEFAULT_SOCIAL_IMAGE,
      imageAlt: BRAND_NAME,
    }
  }

  return {
    title: `${BRAND_NAME} | ${site.home.seoTitle}`,
    description: site.home.seoDescription.replaceAll('{name}', () => BRAND_NAME),
    image: DEFAULT_SOCIAL_IMAGE,
    imageAlt: tr('Trang sức ngọc {0}', BRAND_NAME),
  }
}

const setMetaTag = (selector, attrName, attrValue, content) => {
  let tag = document.head.querySelector(selector)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attrName, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

const setOptionalMetaTag = (selector, attrName, attrValue, content) => {
  const existing = document.head.querySelector(selector)
  if (!content) {
    existing?.remove()
    return
  }
  setMetaTag(selector, attrName, attrValue, content)
}

const updateStructuredData = (route, product, event, seo, canonicalHref) => {
  let script = document.head.querySelector('#cnp-structured-data')
  if (!script) {
    script = document.createElement('script')
    script.id = 'cnp-structured-data'
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }

  const organization = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: BRAND_NAME,
    url: SITE_URL,
    email: contact.email,
  }
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: BRAND_NAME,
    url: SITE_URL,
    publisher: { '@id': `${SITE_URL}/#organization` },
    inLanguage: brand.language,
  }
  const currentPage = {
    '@type': 'WebPage',
    '@id': `${canonicalHref}#webpage`,
    url: canonicalHref,
    name: seo.title,
    description: seo.description,
    isPartOf: { '@id': `${SITE_URL}/#website` },
    inLanguage: brand.language,
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(seo.image),
    },
  }

  const graph = [organization, website, currentPage]

  if (route.name === 'product' && product) {
    graph.push({
      '@type': 'Product',
      '@id': `${canonicalHref}#product`,
      name: product.name,
      description: seo.description,
      image: (product.galleryImages?.length ? product.galleryImages : [product.previewImage]).map(
        toAbsoluteUrl,
      ),
      brand: { '@id': `${SITE_URL}/#organization` },
      category: tr(product.category),
      material: product.materials,
      url: canonicalHref,
      additionalProperty: [
        { '@type': 'PropertyValue', name: tr('Tình trạng'), value: product.availability },
        { '@type': 'PropertyValue', name: tr('Ý nghĩa'), value: product.meaning },
        { '@type': 'PropertyValue', name: tr('Kiểm tra trước khi chọn'), value: product.inspection },
      ],
    })
  }

  if (route.name === 'event' && event) {
    graph.push({
      '@type': 'Event',
      '@id': `${canonicalHref}#event`,
      name: event.title,
      description: seo.description,
      image: event.previewPhotos?.length
        ? event.previewPhotos.map((photo) => toAbsoluteUrl(photo.src))
        : [toAbsoluteUrl(event.coverPhoto?.src || seo.image)],
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: event.location,
        address: event.location,
      },
      organizer: { '@id': `${SITE_URL}/#organization` },
      url: canonicalHref,
    })
  }

  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  })
}

const updateDocumentSeo = (route, product, event) => {
  const seo = getRouteSeo(route, product, event)
  const override =
    route.name === 'product'
      ? product
      : route.name === 'event'
        ? event
        : route.category
          ? catalog.find((c) => c.name === route.category)
          : site[route.name === 'events' ? 'event' : route.name]
  if (override?.seoTitle) seo.title = personalized(override.seoTitle) + ' | ' + BRAND_NAME
  if (override?.seoDescription) seo.description = personalized(override.seoDescription)
  if (override?.shareImage) seo.image = override.shareImage
  if (site.favicon) {
    const icon = document.querySelector('link[rel="icon"]') || document.createElement('link')
    icon.rel = 'icon'
    icon.href = site.favicon
    icon.removeAttribute('type')
    document.head.append(icon)
  }
  const canonicalUrl = new URL(
    localizedPath(publicPath(getRoutePath(route))),
    hostedShop ? location.origin : SITE_URL,
  )
  if (language === 'vi') canonicalUrl.searchParams.delete('lang')
  const canonicalHref = canonicalUrl.href
  const hidden = site.menu.some((m) => m.route === route.name && m.visible === false)
  setOptionalMetaTag(
    'meta[name="robots"]',
    'name',
    'robots',
    route.name === 'notfound' || hidden ? 'noindex' : '',
  )
  const imageHref = toAbsoluteUrl(seo.image)
  let canonical = document.head.querySelector('link[rel="canonical"]')

  for (const [code] of languages) {
    const alternate = code.startsWith('zh') ? languageTag[code] : code
    const link =
      document.head.querySelector('link[rel="alternate"][hreflang="' + alternate + '"]') ||
      document.createElement('link')
    const href = new URL(canonicalHref)
    href.searchParams.set('lang', code)
    link.rel = 'alternate'
    link.hreflang = alternate
    link.href = href.href
    if (!link.isConnected) document.head.append(link)
  }
  document.title = seo.title
  setMetaTag('meta[name="description"]', 'name', 'description', seo.description)
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', seo.title)
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', seo.description)
  setMetaTag(
    'meta[property="og:type"]',
    'property',
    'og:type',
    route.name === 'product' ? 'product' : 'website',
  )
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalHref)
  setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', BRAND_NAME)
  setMetaTag('meta[property="og:locale"]', 'property', 'og:locale', brand.locale)
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', imageHref)
  setMetaTag('meta[property="og:image:alt"]', 'property', 'og:image:alt', seo.imageAlt || seo.title)
  setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image')
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title)
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description)
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', imageHref)
  setOptionalMetaTag(
    'meta[property="product:category"]',
    'property',
    'product:category',
    route.name === 'product' ? tr(product?.category) : '',
  )

  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }

  canonical.setAttribute('href', canonicalHref)
  updateStructuredData(route, product, event, seo, canonicalHref)
}

const createProductMedia = (product) => [
  ...(product.galleryImages || []).map((src, index) => ({
    type: 'image',
    src,
    poster: src,
    label: index === 0 ? tr('Góc chính') : tr('Chi tiết {0}', index + 1),
    description:
      index === 0
        ? tr('Góc nhìn tổng thể để cảm nhận tỷ lệ và dáng đeo.')
        : tr('Góc cận để quan sát vân, chất liệu và độ bóng.'),
  })),
  ...(product.videos || []).map((video, index) => ({
    type: 'video',
    src: video.src,
    poster: video.poster || product.previewImage,
    label: video.label || tr('Chuyển động {0}', index + 1),
    duration: video.duration || '',
    description:
      video.description || tr('Video giúp cảm nhận độ bóng, chuyển động và ánh sáng trên bề mặt ngọc.'),
  })),
]

const getProductMediaStats = (product) => {
  const imageCount = product.galleryImages?.length || 0
  const videoCount = product.videos?.length || 0
  const summary = [imageCount ? tr('{0} ảnh', imageCount) : '', videoCount ? tr('{0} video', videoCount) : '']
    .filter(Boolean)
    .join(' · ')

  return {
    imageCount,
    videoCount,
    summary: summary || tr('Góc nhìn riêng'),
    videoLabel: videoCount ? tr('{0} video ánh sáng', videoCount) : '',
  }
}

const formatMediaCount = (mediaItems) => {
  const imageCount = mediaItems.filter((item) => item.type === 'image').length
  const videoCount = mediaItems.filter((item) => item.type === 'video').length
  return [imageCount ? tr('{0} ảnh', imageCount) : '', videoCount ? tr('{0} video', videoCount) : '']
    .filter(Boolean)
    .join(' · ')
}

const searchable = searchIndex(sourceSite, rawProducts)
const colours = new Map(products.map((p) => [p.id, colourGroups(p.profile.color)]))

// Pass filters only to the next language reload in this tab, not to shared links.
const filterKey = 'cnp-language-filters'
function restoreFilters() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(filterKey))
    sessionStorage.removeItem(filterKey)
    if (saved?.path === getRoutePath(parseRoute())) return saved
  } catch {}
  return {}
}

function ShopLink({ to, onClick, ...props }) {
  return (
    <a
      {...props}
      href={localizedPath(publicPath(to))}
      onClick={(event) => {
        if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
        event.preventDefault()
        onClick(event)
      }}
    />
  )
}

const sortProductList = (items, sortMode) => {
  const sorted = [...items]

  if (sortMode === 'name') {
    return sorted.sort((a, b) => collator.compare(a.name, b.name))
  }

  if (sortMode === 'category') {
    return sorted.sort(
      (a, b) =>
        getCategorySortRank(a.category) - getCategorySortRank(b.category) || collator.compare(a.name, b.name),
    )
  }

  return sorted
}

function parseRoute(
  pathname = new URLSearchParams(window.location.search).get('view') ||
    (hostedShop ? '/' : window.location.pathname),
) {
  const path = ((pathname || '/') + '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/'

  if (path === '/' || path === '/index.html') {
    return { name: 'home' }
  }

  const custom = site.menu.find((m) => m.route.startsWith('page-') && m.path === path)
  if (custom) return { name: custom.route }

  if (path === '/collection') {
    return { name: 'collection' }
  }

  if (path.startsWith('/collection/')) {
    const [, categorySlug] = path.split('/').filter(Boolean)
    const category = getCategoryFromSlug(categorySlug)
    return category ? { name: 'collection', category } : { name: 'notfound' }
  }

  if (path === '/concierge') {
    return { name: 'concierge' }
  }

  if (path === '/event' || path === '/matching') {
    return { name: 'events' }
  }

  if (path.startsWith('/event/')) {
    const [, eventSlug] = path.split('/').filter(Boolean)
    return getEventBySlug(eventSlug)
      ? { name: 'event', slug: getEventBySlug(eventSlug).slug }
      : { name: 'notfound' }
  }

  if (path.startsWith('/matching/')) {
    const [, eventSlug] = path.split('/').filter(Boolean)
    return getEventBySlug(eventSlug)
      ? { name: 'event', slug: getEventBySlug(eventSlug).slug }
      : { name: 'notfound' }
  }

  if (path === '/care') {
    return { name: 'care' }
  }

  if (path === '/about') {
    return { name: 'about' }
  }

  if (path === '/contact') {
    return { name: 'contact' }
  }

  if (path.startsWith('/product/')) {
    const [, productId] = path.split('/').filter(Boolean)
    return getProductById(productId)
      ? { name: 'product', id: productId }
      : { name: 'notfound', unavailable: true }
  }

  return { name: 'notfound' }
}

function createPath(path) {
  if (!path) return '/'
  const normalizedPath = String(path).trim()
  return normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`
}

function useScrollReveal(rootRef, dependencies = []) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return

    const animateNode = (node) => {
      if (!node || node.dataset.revealed === '1') return
      node.dataset.revealed = '1'

      const isStagger = node.classList.contains('reveal-stagger')
      const isCard = node.classList.contains('reveal-card')
      const revealY = clamp(parseFloat(node.dataset.revealY) || (isCard ? 18 : 16), -120, 120)
      const revealX = clamp(parseFloat(node.dataset.revealRotateX) || (isCard ? 6 : 0), -30, 30)
      const revealZ = clamp(parseFloat(node.dataset.revealRotateZ) || 0, -40, 40)
      const duration = clamp(parseFloat(node.dataset.revealDuration) || (isCard ? 650 : 560), 140, 900)
      const baseTranslateZ = isCard ? 20 : 0

      animate(node, {
        opacity: [0, 1],
        translateY: [revealY, 0],
        rotateX: [revealX, 0],
        rotateY: [clamp(parseFloat(node.dataset.revealRotateY) || 0, -30, 30), 0],
        translateZ: [baseTranslateZ + revealZ, 0],
        filter: ['blur(2px)', 'blur(0px)'],
        duration,
        easing: 'outCubic',
      })

      if (isStagger) {
        animate(Array.from(node.children), {
          opacity: [0, 1],
          translateY: [14, 0],
          rotateX: [2, 0],
          filter: ['blur(2px)', 'blur(0px)'],
          duration: clamp(parseFloat(node.dataset.revealDuration) || 520, 140, 700),
          easing: 'outCubic',
          delay: stagger(64),
        })
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          animateNode(entry.target)
          observer.unobserve(entry.target)
        })
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px 12% 0px',
      },
    )

    const revealNodes = Array.from(root.querySelectorAll('.reveal-up, .reveal-stagger, .reveal-card'))
    revealNodes.forEach((node) => {
      observer.observe(node)
    })

    requestAnimationFrame(() => {
      revealNodes.forEach((node) => {
        const rect = node.getBoundingClientRect()
        if (rect.top < window.innerHeight * 0.98 && rect.bottom > 0) {
          animateNode(node)
          observer.unobserve(node)
        }
      })
    })

    return () => observer.disconnect()
  }, [rootRef, ...dependencies])
}

function useScrollParallax(rootRef, dependencies = []) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return

    const layers = Array.from(root.querySelectorAll('[data-parallax-speed]'))
    if (!layers.length) return

    let frameId = 0
    const maxShift = 42
    const maxDepth = 28
    const maxRotate = 10

    const applyParallax = () => {
      const viewportHeight = window.innerHeight

      layers.forEach((layer) => {
        const bounds = layer.getBoundingClientRect()

        if (bounds.bottom < -viewportHeight * 0.25 || bounds.top > viewportHeight * 1.35) {
          return
        }

        const speed = clamp(parseFloat(layer.dataset.parallaxSpeed) || 0.08, 0, 2.5)
        const axis = layer.dataset.parallaxAxis || 'y'
        const direction = layer.dataset.parallaxDirection || 'normal'
        const rotateLevel = clamp(parseFloat(layer.dataset.parallaxRotate) || 0, 0, 2)
        const rotateAxis = layer.dataset.parallaxRotateAxis || 'both'
        const depthLevel = clamp(parseFloat(layer.dataset.parallaxDepth) || 0, 0, 2.5)
        const anchor = (viewportHeight - bounds.top) / (viewportHeight + bounds.height)
        const rawShift = (anchor - 0.5) * 2 * maxShift * speed
        const shift = direction === 'reverse' ? -rawShift : rawShift

        const depthShift = (anchor - 0.5) * 2 * maxDepth * depthLevel * speed
        const rawRotate = (anchor - 0.5) * 2 * maxRotate * rotateLevel
        const rotateX = rotateAxis === 'y' ? 0 : rawRotate
        const rotateY = rotateAxis === 'x' ? 0 : -rawRotate

        const x = axis === 'x' ? `${shift.toFixed(2)}px` : '0px'
        const y = axis === 'y' ? `${shift.toFixed(2)}px` : '0px'

        layer.style.setProperty('--scroll-parallax-x', x)
        layer.style.setProperty('--scroll-parallax-y', y)
        layer.style.setProperty('--scroll-parallax-z', `${depthShift.toFixed(2)}px`)
        layer.style.setProperty('--scroll-parallax-rotate-x', `${rotateX.toFixed(2)}deg`)
        layer.style.setProperty('--scroll-parallax-rotate-y', `${rotateY.toFixed(2)}deg`)
      })

      frameId = 0
    }

    const onFrame = () => {
      if (frameId) return
      frameId = requestAnimationFrame(applyParallax)
    }

    window.addEventListener('scroll', onFrame, { passive: true })
    window.addEventListener('resize', onFrame, { passive: true })
    onFrame()

    return () => {
      window.removeEventListener('scroll', onFrame)
      window.removeEventListener('resize', onFrame)
      cancelAnimationFrame(frameId)
    }
  }, [rootRef, ...dependencies])
}

function usePointerTilt({ intensity = 14, lift = 6 } = {}) {
  const frameRef = useRef(0)

  const onPointerMove = useCallback(
    (event) => {
      if (!event.currentTarget || prefersReducedMotion()) return

      const element = event.currentTarget
      const bounds = element.getBoundingClientRect()

      cancelAnimationFrame(frameRef.current)
      frameRef.current = requestAnimationFrame(() => {
        const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2
        const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2

        const rotateX = clamp(-y * intensity, -20, 20)
        const rotateY = clamp(x * intensity, -20, 20)
        const translateZ = clamp((Math.abs(x) + Math.abs(y)) * lift, 0, lift + 6)

        element.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`)
        element.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`)
        element.style.setProperty('--tilt-z', `${translateZ.toFixed(2)}px`)
        element.style.setProperty('--spot-x', `${(50 + x * 45).toFixed(0)}%`)
        element.style.setProperty('--spot-y', `${(50 + y * 45).toFixed(0)}%`)
        element.style.setProperty('--gloss', '1')
      })
    },
    [intensity, lift],
  )

  const onPointerLeave = useCallback((event) => {
    const element = event.currentTarget
    if (!element) return

    cancelAnimationFrame(frameRef.current)
    element.style.setProperty('--tilt-x', '0deg')
    element.style.setProperty('--tilt-y', '0deg')
    element.style.setProperty('--tilt-z', '0px')
    element.style.setProperty('--spot-x', '50%')
    element.style.setProperty('--spot-y', '50%')
    element.style.setProperty('--gloss', '0')
  }, [])

  useEffect(
    () => () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
      }
    },
    [],
  )

  return {
    onPointerMove,
    onPointerLeave,
  }
}

function App() {
  const [route, setRoute] = useState(() => parseRoute())
  const [saved] = useState(restoreFilters)
  const [query, setQuery] = useState(saved.query || '')
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const initialRoute = parseRoute()
    return initialRoute.name === 'collection' ? initialRoute.category || ALL_FILTER : ALL_FILTER
  })
  const [subgroup, setSubgroup] = useState(saved.subgroup || ALL_FILTER)
  const [selectedOrigin, setSelectedOrigin] = useState(saved.selectedOrigin || ALL_FILTER)
  const [selectedColor, setSelectedColor] = useState(saved.selectedColor || ALL_FILTER)
  const [selectedMetal, setSelectedMetal] = useState(saved.selectedMetal || ALL_FILTER)
  const [selectedMood, setSelectedMood] = useState(saved.selectedMood || ALL_FILTER)
  const [sortMode, setSortMode] = useState(saved.sortMode || 'featured')
  const deferredQuery = useDeferredValue(query)
  const pageRef = useRef(null)
  const mainRef = useRef(null)
  const routeProgressRef = useRef(null)

  const openProduct = useCallback((product) => {
    if (!product?.id) return
    const targetPath = createPath(`/product/${product.id}`)
    const href = localizedPath(publicPath(targetPath))
    if (href !== location.pathname + location.search) window.history.pushState({}, '', href)
    setRoute(parseRoute(targetPath))
  }, [])

  const navigate = useCallback((path) => {
    const targetPath = createPath(path)
    const href = localizedPath(publicPath(targetPath))
    if (href !== location.pathname + location.search) window.history.pushState({}, '', href)
    setMenuOpen(false)
    setRoute(parseRoute(targetPath))
  }, [])

  const openEvent = useCallback(
    (event) => {
      navigate(getEventPath(event))
    },
    [navigate],
  )

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const categoryOptions = useMemo(
    () => [ALL_FILTER, ...sortCategories(Array.from(new Set(products.map((product) => product.category))))],
    [],
  )
  const originOptions = useMemo(
    () => [ALL_FILTER, ...Array.from(new Set(products.map((product) => product.origin)))],
    [],
  )
  const colorOptions = useMemo(() => [ALL_FILTER, ...new Set([...colours.values()].flat())], [])
  const metalOptions = useMemo(
    () => [
      ALL_FILTER,
      ...uniqueProfileValues(products, (profile) => profile.metal, { exclude: ['không rõ'] }),
    ],
    [],
  )
  const moodOptions = useMemo(
    () => [ALL_FILTER, ...uniqueProfileValues(products, (profile) => profile.mood.map(moodKey))],
    [],
  )

  useEffect(() => {
    if (route.name !== 'collection') return
    const routeCategory = route.category || ALL_FILTER
    if (selectedCategory !== routeCategory) {
      setSelectedCategory(routeCategory)
      setSubgroup(ALL_FILTER)
    }
  }, [route.name, route.category, selectedCategory])

  const filteredProducts = useMemo(() => {
    const term = searchKey(deferredQuery)
    const matched = products.filter((product) => {
      const profile = getProductProfile(product)

      return (
        (!term || searchable.get(product.id).includes(term)) &&
        (selectedCategory === ALL_FILTER || product.category === selectedCategory) &&
        (subgroup === ALL_FILTER || product.subcategory === subgroup) &&
        (selectedOrigin === ALL_FILTER || product.origin === selectedOrigin) &&
        (selectedColor === ALL_FILTER || colours.get(product.id).includes(selectedColor)) &&
        (selectedMetal === ALL_FILTER || profile.metal === selectedMetal) &&
        (selectedMood === ALL_FILTER || profile.mood.some((m) => moodKey(m) === selectedMood))
      )
    })
    return sortProductList(matched, sortMode)
  }, [
    deferredQuery,
    subgroup,
    selectedCategory,
    selectedOrigin,
    selectedColor,
    selectedMetal,
    selectedMood,
    sortMode,
  ])

  const handleCategoryChange = useCallback(
    (category) => {
      setSubgroup(ALL_FILTER)
      setSelectedCategory(category)
      if (route.name === 'collection') {
        navigate(getCategoryPath(category))
      }
    },
    [navigate, route.name],
  )

  const clearCollectionControls = useCallback(() => {
    setQuery('')
    setSubgroup(ALL_FILTER)
    setSelectedCategory(ALL_FILTER)
    setSelectedOrigin(ALL_FILTER)
    setSelectedColor(ALL_FILTER)
    setSelectedMetal(ALL_FILTER)
    setSelectedMood(ALL_FILTER)
    setSortMode('featured')
    if (route.name === 'collection' && route.category) {
      navigate('/collection')
    }
  }, [navigate, route.category, route.name])

  const selectedProduct = route.name === 'product' && route.id ? getProductById(route.id) : featuredProduct
  const selectedEvent = route.name === 'event' ? getEventBySlug(route.slug) || featuredEvent : featuredEvent
  const visibleProductKey = filteredProducts.map((product) => product.id).join('|')
  const matchedProducts = useMemo(() => getMatchedProducts(selectedProduct, 4), [selectedProduct])

  useEffect(() => {
    const canonical = getRoutePath(route)
    if (
      (route.category || route.name === 'event') &&
      location.pathname !== '/' &&
      location.pathname.replace(/\/+$/, '') !== canonical
    )
      history.replaceState({}, '', localizedPath(publicPath(canonical)))
    updateDocumentSeo(route, selectedProduct, selectedEvent)
  }, [route, selectedProduct, selectedEvent])

  useEffect(() => {
    const root = pageRef.current
    if (!root || prefersReducedMotion()) return

    animate(root.querySelector('.site-header'), {
      opacity: [0, 1],
      translateY: ['-12px', 0],
      duration: 700,
      easing: 'outQuart',
    })
  }, [])

  useScrollReveal(pageRef, [route.name, route.slug, visibleProductKey])
  useScrollParallax(pageRef, [route.name, route.slug])

  useEffect(() => {
    if (route.name !== 'collection' && searchOpen) {
      setSearchOpen(false)
    }
  }, [route.name, searchOpen])

  useEffect(() => {
    const main = mainRef.current
    if (!main) return

    main.focus({ preventScroll: true })
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }, [route.name, route.id, route.slug])

  useEffect(() => {
    if (prefersReducedMotion()) return

    const main = mainRef.current
    const progressShell = routeProgressRef.current
    const progressFill = progressShell?.querySelector('span')

    if (progressShell && progressFill) {
      progressShell.style.opacity = '0'
      progressFill.style.transform = 'scaleX(0)'

      animate(progressShell, {
        opacity: [0, 1, 1, 0],
        duration: 760,
        easing: 'linear',
      })

      animate(progressFill, {
        scaleX: [0, 0.74, 1],
        duration: 720,
        easing: 'outCubic',
      })
    }

    if (main) {
      animate(main, {
        opacity: [0, 1],
        translateY: [14, 0],
        filter: ['blur(5px)', 'blur(0px)'],
        duration: 360,
        easing: 'outCubic',
      })
    }
  }, [route.name, route.id, route.slug])

  useEffect(() => {
    const root = pageRef.current
    if (!root || prefersReducedMotion()) return

    const cues = Array.from(root.querySelectorAll('.motion-cue'))
    if (!cues.length) return

    animate(cues, {
      translateX: [0, 5, 0],
      duration: 560,
      easing: 'outCubic',
      delay: stagger(44),
    })
  }, [route.name, route.id, route.slug, visibleProductKey])

  return (
    <>
      <StudioStyles />
      <div
        data-page={appearance.studio ? ({ events: 'event', event: 'eventDetail' }[route.name] || route.name) : undefined}
        className={appearance.motion === 'calm' ? 'app-shell' : 'app-shell js-animate'}
        ref={pageRef}
      >
        <StudioRegion route="header">
          <Header
            query={query}
            setQuery={setQuery}
            searchOpen={searchOpen}
            setSearchOpen={setSearchOpen}
            menuOpen={menuOpen}
            setMenuOpen={setMenuOpen}
            onLanguage={(code) => {
              if (route.name === 'collection') {
                try {
                  sessionStorage.setItem(
                    filterKey,
                    JSON.stringify({
                      path: getRoutePath(route),
                      query,
                      subgroup,
                      selectedOrigin,
                      selectedColor,
                      selectedMetal,
                      selectedMood,
                      sortMode,
                    }),
                  )
                } catch {}
              }
              changeLanguage(code)
            }}
            onNavigate={navigate}
            showSearch={route.name === 'collection'}
            currentRoute={route.name === 'events' ? 'event' : route.name}
          />
        </StudioRegion>
        <div className="route-progress" aria-hidden="true" ref={routeProgressRef}>
          <span />
        </div>
        <main ref={mainRef} tabIndex="-1" aria-label={tr('Nội dung chính')}>
          {route.name.startsWith('page-') ? (
            <CustomPage route={route.name} />
          ) : route.name === 'home' ? (
            <HomePage products={products} onExplore={() => navigate('/collection')} onSelect={openProduct} />
          ) : route.name === 'collection' ? (
            <Collection
              products={filteredProducts}
              totalCount={products.length}
              query={query}
              setQuery={setQuery}
              subgroup={subgroup}
              setSubgroup={setSubgroup}
              categories={categoryOptions}
              origins={originOptions}
              colors={colorOptions}
              metals={metalOptions}
              moods={moodOptions}
              selectedCategory={selectedCategory}
              setSelectedCategory={handleCategoryChange}
              selectedOrigin={selectedOrigin}
              setSelectedOrigin={setSelectedOrigin}
              selectedColor={selectedColor}
              setSelectedColor={setSelectedColor}
              selectedMetal={selectedMetal}
              setSelectedMetal={setSelectedMetal}
              selectedMood={selectedMood}
              setSelectedMood={setSelectedMood}
              sortMode={sortMode}
              setSortMode={setSortMode}
              onSelect={openProduct}
              onClearSearch={clearCollectionControls}
            />
          ) : route.name === 'concierge' ? (
            <ConciergePage onNavigate={navigate} />
          ) : route.name === 'events' ? (
            <EventsPage events={events} onSelect={openEvent} />
          ) : route.name === 'event' ? (
            <StudioRegion route="eventDetail">
              <EventPage event={selectedEvent} onBack={() => navigate('/event')} />
            </StudioRegion>
          ) : route.name === 'care' ? (
            <CarePage onNavigate={navigate} />
          ) : route.name === 'about' ? (
            <AboutPage onNavigate={navigate} />
          ) : route.name === 'contact' ? (
            <ContactBand />
          ) : route.name === 'product' ? (
            <DetailSection
              product={selectedProduct}
              matchedProducts={matchedProducts}
              onSelect={openProduct}
              onBack={() => navigate('/collection')}
            />
          ) : (
            <NotFoundPage onNavigate={navigate} unavailable={route.unavailable} />
          )}
        </main>
        <StudioRegion route="footer">
          <Footer onNavigate={navigate} />
        </StudioRegion>
      </div>
    </>
  )
}

function HomePage({ products, onExplore, onSelect }) {
  const heroProduct = getProductById(site.hero) || products[0]
  const signatureProducts = site.home.picks?.length
    ? site.home.picks.map(getProductById).filter(Boolean)
    : [heroProduct, ...products.filter((product) => product.id !== heroProduct.id)].slice(0, 5)

  return (
    <>
      <PageSections
        route="home"
        slots={{
          intro: (
            <>
              <ProductDepthScene product={heroProduct} onExplore={onExplore} onSelect={onSelect} />
            </>
          ),
          featured: (
            <>
              <HomeSignature products={signatureProducts} onExplore={onExplore} onSelect={onSelect} />
            </>
          ),
          trust: (
            <>
              <TrustBand compact />
            </>
          ),
        }}
      />
    </>
  )
}

function HomeSignature({ products, onExplore, onSelect }) {
  return (
    <section className="home-signature section">
      <div className="home-signature-heading reveal-up">
        <h2>{site.home.featured}</h2>
        <ShopLink to="/collection" className="text-link collection-link" onClick={onExplore}>
          {home.all}
          <ArrowRight className="motion-cue" size={16} />
        </ShopLink>
      </div>
      <div className="signature-rail reveal-stagger" aria-label={home.featured}>
        {products.map((product, index) => (
          <ShopLink
            to={'/product/' + product.id}
            className={`signature-card ${index === 0 ? 'is-large' : ''}`}
            key={product.id}
            onClick={() => onSelect(product)}
            data-testid={`signature-card-${product.id}`}
          >
            <ProductImageFrame
              src={product.previewImage}
              alt={product.name}
              className="signature-image"
              sizes={index === 0 ? '(max-width: 860px) 100vw, 48vw' : '(max-width: 860px) 45vw, 16vw'}
            />
            <span>
              <small>{tr(product.category)}</small>
              <strong>{product.name}</strong>
              <Availability product={product} />
            </span>
          </ShopLink>
        ))}
      </div>
    </section>
  )
}

function ChatLinks({ text }) {
  const [copied, setCopied] = useState(false)
  const wa = site.whatsapp ? new URL(site.whatsapp) : null
  wa?.searchParams.set('text', text)
  return (
    <div className="chat-links">
      {contact.zalo && (
        <>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                setCopied(true)
              } catch {
                window.prompt(tr('Sao chép nội dung'), text)
              }
            }}
          >
            {copied ? tr('Đã sao chép · Dán vào Zalo') : tr('Sao chép cho Zalo')}
          </button>
          <a href={contact.zalo} target="_blank" rel="noreferrer">
            Zalo ↗
          </a>
        </>
      )}
      {wa && (
        <a href={wa.href} target="_blank" rel="noreferrer">
          WhatsApp ↗
        </a>
      )}
    </div>
  )
}
function ConciergePage({ onNavigate }) {
  const preferenceGroups = (concierge.questions ?? localized(questions)).map((q, i) => ({
    ...q,
    options:
      i === 0 && !q.options.filter(Boolean).length
        ? catalog.filter((c) => products.some((p) => p.category === c.name)).map((c) => tr(c.name))
        : q.options.filter(Boolean),
  }))
  const [selectedPreferences, setSelectedPreferences] = useState(() =>
    Object.fromEntries(preferenceGroups.map((g) => [g.label, g.options[0]])),
  )
  const selectPreference = (groupLabel, option) => {
    setSelectedPreferences((current) => ({
      ...current,
      [groupLabel]: option,
    }))
  }

  return (
    <section className="luxury-page section concierge-page">
      <PageSections
        route="concierge"
        slots={{
          intro: (
            <>
              <div className="luxury-page-hero reveal-up">
                <div>
                  {!site.concierge.hideTitle && <h1>{site.concierge.title}</h1>}
                  <p>{site.concierge.intro.replaceAll('{name}', () => BRAND_NAME)}</p>
                  <div className="luxury-hero-actions">
                    <a className="button primary" href={getProductInquiryHref(null, selectedPreferences)}>
                      {concierge.cta} <ContactIcon size={18} />
                    </a>
                    <ShopLink
                      to="/collection"
                      className="text-link"
                      onClick={() => onNavigate('/collection')}
                    >
                      {concierge.browse} <ArrowRight className="motion-cue" size={16} />
                    </ShopLink>
                  </div>
                </div>
                <div className="consult-panel" aria-label={tr('Gợi ý thông tin tư vấn')}>
                  {preferenceGroups.map((group) => (
                    <div className="preference-row" key={group.label}>
                      <span>{group.label}</span>
                      <div>
                        {group.options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={selectedPreferences[group.label] === option ? 'is-selected' : ''}
                            onClick={() => selectPreference(group.label, option)}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <details className="inquiry">
                    <summary>{tr('Xem nội dung gửi')}</summary>
                    <p>{inquiryBody(null, selectedPreferences)}</p>
                  </details>
                  <a className="text-link" href={getProductInquiryHref(null, selectedPreferences)}>
                    {tr('Gửi email')}
                  </a>
                  <ChatLinks text={inquiryBody(null, selectedPreferences)} />
                </div>
              </div>
            </>
          ),
          process: (
            <>
              <div className="concierge-flow reveal-stagger">
                {concierge.process.map(({ title, text }, i) => (
                  <article className="numbered-note" key={i}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </article>
                ))}
              </div>
            </>
          ),
          advice: (
            <>
              <div className="concierge-media-row reveal-up">
                <ProductImageFrame
                  src={site.concierge.image}
                  alt={tr('Hoa tai ngọc xanh dáng rơi')}
                  className="concierge-media"
                  sizes="(max-width: 860px) 100vw, 38vw"
                />
                <div>
                  <h2>{site.concierge.subtitle}</h2>
                  <p>{site.concierge.text}</p>
                </div>
              </div>
            </>
          ),
        }}
      />
    </section>
  )
}

function EventsPage({ events: eventItems, onSelect }) {
  const totalPhotos = useMemo(
    () => eventItems.reduce((total, event) => total + (event.totalPhotos || 0), 0),
    [eventItems],
  )
  const featured = eventItems[0]
  const coverPhoto = featured?.coverPhoto || featured?.previewPhotos?.[0]

  return (
    <section className="luxury-page section events-index-page">
      <PageSections
        route="event"
        slots={{
          intro: (
            <>
              <div className="events-index-hero reveal-up">
                <div className="events-index-copy">
                  <p className="section-kicker">{eventIndex.label}</p>
                  {!site.event.hideTitle && <h1>{site.event.title}</h1>}
                  <p>{site.event.intro}</p>
                  <div className="event-stat-row" aria-label={tr('Tóm tắt sự kiện')}>
                    {[
                      [MapPin, tr('Không gian'), tr('{0} sự kiện', eventItems.length)],
                      [Clock3, tr('Ghi lại'), tr('Ảnh thật')],
                      [Images, tr('Thư viện'), tr('{0} ảnh', totalPhotos)],
                    ].map(([Icon, label, value]) => (
                      <span key={label}>
                        <Icon size={18} />
                        <small>{label}</small>
                        <strong>{value}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                {featured && coverPhoto && (
                  <ShopLink
                    to={getEventPath(featured)}
                    className="events-feature-card parallax-layer"
                    aria-label={tr('Xem {0}', featured.shortTitle || featured.title)}
                    onClick={() => onSelect(featured)}
                  >
                    <OptimizedImage
                      src={coverPhoto.src}
                      alt={coverPhoto.alt}
                      loading="eager"
                      fetchPriority="high"
                      width={coverPhoto.width}
                      height={coverPhoto.height}
                      sizes="(max-width: 860px) 92vw, 44vw"
                    />
                    <span>
                      <small>{featured.sourceLabel}</small>
                      <strong>{featured.shortTitle || featured.title}</strong>
                      <ArrowRight className="motion-cue" size={18} />
                    </span>
                  </ShopLink>
                )}
              </div>
            </>
          ),
          list: (
            <>
              <div className="events-list-section reveal-up">
                <div className="events-list-heading">
                  <p className="section-kicker">{eventIndex.listLabel}</p>
                  <h2>{site.event.subtitle}</h2>
                </div>
                <div className="events-list reveal-stagger">
                  {eventItems.map((event, index) => {
                    const photo = event.coverPhoto || event.previewPhotos?.[0]

                    return (
                      <ShopLink
                        to={getEventPath(event)}
                        className="event-list-card"
                        key={event.slug}
                        onClick={() => onSelect(event)}
                      >
                        <span className="event-list-number">{String(index + 1).padStart(2, '0')}</span>
                        {photo && (
                          <span className="event-list-media" aria-hidden="true">
                            <OptimizedImage
                              src={photo.src}
                              alt=""
                              loading="lazy"
                              width={photo.width}
                              height={photo.height}
                              sizes="(max-width: 640px) 34vw, 190px"
                            />
                          </span>
                        )}
                        <span className="event-list-copy">
                          <small>{event.sourceLabel}</small>
                          <strong>{event.indexTitle || event.shortTitle || event.title}</strong>
                          <p>{event.indexLead || event.description}</p>
                          <em>{tr('{0} ảnh', event.totalPhotos)}</em>
                        </span>
                        <ArrowRight className="motion-cue" size={18} />
                      </ShopLink>
                    )
                  })}
                </div>
              </div>
            </>
          ),
        }}
      />
    </section>
  )
}

function EventPage({ event, onBack }) {
  const eventRef = useRef(null)
  const [activeGroup, setActiveGroup] = useState('all')
  const [visibleCount, setVisibleCount] = useState(EVENT_GALLERY_BATCH_SIZE)
  const [activePhotoIndex, setActivePhotoIndex] = useState(null)
  const eventPhotos = event?.photos || []
  const eventGroups = event?.groups || []
  const eventHighlights = event?.highlights || []
  const featuredPhotos = useMemo(
    () =>
      (event?.featuredPhotoIds || [])
        .map((id) => eventPhotos.find((photo) => photo.id === id))
        .filter(Boolean),
    [event?.featuredPhotoIds, eventPhotos],
  )
  const filteredPhotos = useMemo(
    () => (activeGroup === 'all' ? eventPhotos : eventPhotos.filter((photo) => photo.group === activeGroup)),
    [activeGroup, eventPhotos],
  )
  const visiblePhotos = filteredPhotos.slice(0, visibleCount)
  const activePhoto = activePhotoIndex === null ? null : filteredPhotos[activePhotoIndex]
  const hiddenPhotoCount = Math.max(0, filteredPhotos.length - visiblePhotos.length)
  const stats = [
    [MapPin, tr('Địa điểm'), event?.location || ''],
    [Clock3, tr('Thời gian'), event?.date || ''],
    [Images, tr('Khoảnh khắc'), tr('{0} ảnh', event?.totalPhotos || eventPhotos.length)],
  ]

  const openPhoto = useCallback(
    (photo) => {
      const index = filteredPhotos.findIndex((item) => item.id === photo.id)
      if (index >= 0) setActivePhotoIndex(index)
    },
    [filteredPhotos],
  )

  const closeLightbox = useCallback(() => {
    setActivePhotoIndex(null)
  }, [])

  const moveLightbox = useCallback(
    (direction) => {
      setActivePhotoIndex((current) => {
        if (current === null || !filteredPhotos.length) return current
        return (current + direction + filteredPhotos.length) % filteredPhotos.length
      })
    },
    [filteredPhotos.length],
  )

  useEffect(() => {
    setVisibleCount(EVENT_GALLERY_BATCH_SIZE)
    setActivePhotoIndex(null)
  }, [activeGroup])

  useEffect(() => {
    setActiveGroup('all')
    setVisibleCount(EVENT_GALLERY_BATCH_SIZE)
    setActivePhotoIndex(null)
  }, [event?.slug])

  useEffect(() => {
    const root = eventRef.current
    if (!root || prefersReducedMotion()) return

    const galleryItems = Array.from(root.querySelectorAll('.event-photo-button')).slice(0, 24)
    if (!galleryItems.length) return

    animate(galleryItems, {
      opacity: [0, 1],
      translateY: [22, 0],
      filter: ['blur(8px)', 'blur(0px)'],
      duration: 420,
      easing: 'outCubic',
      delay: stagger(24),
    })
  }, [activeGroup, visibleCount])

  useEffect(() => {
    if (!activePhoto) return undefined

    const previousOverflow = document.body.style.overflow
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeLightbox()
      if (event.key === 'ArrowLeft') moveLightbox(-1)
      if (event.key === 'ArrowRight') moveLightbox(1)
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [activePhoto, closeLightbox, moveLightbox])

  return (
    <section className="luxury-page section event-page" ref={eventRef}>
      <button className="event-back-link text-link reveal-up" type="button" onClick={onBack}>
        <ChevronLeft size={16} />
        {tr('Tất cả sự kiện')}
      </button>
      <div className="event-hero reveal-up">
        <div className="event-hero-copy">
          <p className="section-kicker">{event?.eyebrow || tr('EVENT')}</p>
          <h1>{event?.detailTitle || event?.title}</h1>
          <p>{event?.detailLead || event?.description}</p>
          <div className="event-stat-row" aria-label={tr('Thông tin sự kiện')}>
            {stats.map(([Icon, label, value]) => (
              <span key={label}>
                <Icon size={18} />
                <small>{label}</small>
                <strong>{value}</strong>
              </span>
            ))}
          </div>
        </div>
        <div className="event-hero-gallery" aria-label={tr('Ảnh nổi bật từ sự kiện')}>
          {featuredPhotos.map((photo, index) => (
            <figure className={`event-hero-card ${index === 0 ? 'is-main' : ''}`} key={photo.id}>
              <OptimizedImage
                src={photo.src}
                alt={photo.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : undefined}
                width={photo.width}
                height={photo.height}
                sizes={index === 0 ? '(max-width: 860px) 92vw, 42vw' : '(max-width: 860px) 44vw, 18vw'}
              />
            </figure>
          ))}
        </div>
      </div>

      <div className="event-story-grid reveal-stagger">
        {eventHighlights.map((highlight, index) => (
          <article className="event-highlight-card" key={highlight.title}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <h2>{highlight.title}</h2>
            <p>{highlight.text}</p>
          </article>
        ))}
      </div>

      <div className="event-gallery-section" id="event-gallery">
        <div className="event-gallery-heading reveal-up">
          <div>
            <p className="section-kicker">{tr('Thư viện sự kiện')}</p>
            <h2>{event?.galleryTitle || tr('{0} khoảnh khắc thật.', eventPhotos.length)}</h2>
          </div>
          <p>{event?.galleryDescription}</p>
        </div>

        <div className="event-gallery-controls reveal-up" aria-label={tr('Lọc ảnh sự kiện')}>
          {eventGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              className={group.id === activeGroup ? 'filter-chip is-active' : 'filter-chip'}
              aria-pressed={group.id === activeGroup}
              onClick={() => setActiveGroup(group.id)}
            >
              {group.label}
            </button>
          ))}
        </div>

        <div className="event-gallery-count" aria-live="polite">
          {tr('Đang hiển thị {0} / {1} ảnh', visiblePhotos.length, filteredPhotos.length)}
        </div>

        <div className="event-photo-grid reveal-stagger">
          {visiblePhotos.map((photo, index) => (
            <EventPhotoButton key={photo.id} photo={photo} index={index} onOpen={() => openPhoto(photo)} />
          ))}
        </div>

        {hiddenPhotoCount > 0 && (
          <div className="event-load-more">
            <button
              className="button secondary"
              type="button"
              onClick={() => setVisibleCount((count) => count + EVENT_GALLERY_BATCH_SIZE)}
            >
              {tr('Xem thêm {0} ảnh', Math.min(EVENT_GALLERY_BATCH_SIZE, hiddenPhotoCount))}
              <ArrowRight className="motion-cue" size={16} />
            </button>
          </div>
        )}
      </div>

      {activePhoto &&
        createPortal(
          <div
            className="event-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={tr('Ảnh sự kiện')}
            onClick={closeLightbox}
          >
            <button
              className="event-lightbox-close"
              type="button"
              aria-label={tr('Đóng ảnh')}
              onClick={closeLightbox}
            >
              <X size={22} />
            </button>
            <button
              className="event-lightbox-nav is-prev"
              type="button"
              aria-label={tr('Ảnh trước')}
              onClick={(event) => {
                event.stopPropagation()
                moveLightbox(-1)
              }}
            >
              <ChevronLeft size={26} />
            </button>
            <figure className="event-lightbox-frame" onClick={(event) => event.stopPropagation()}>
              <OptimizedImage
                src={activePhoto.src}
                alt={activePhoto.alt}
                loading="eager"
                width={activePhoto.width}
                height={activePhoto.height}
                sizes="96vw"
              />
              <figcaption>
                <span>{activePhoto.groupLabel}</span>
                <strong>
                  {activePhotoIndex + 1} / {filteredPhotos.length}
                </strong>
              </figcaption>
            </figure>
            <button
              className="event-lightbox-nav is-next"
              type="button"
              aria-label={tr('Ảnh tiếp theo')}
              onClick={(event) => {
                event.stopPropagation()
                moveLightbox(1)
              }}
            >
              <ArrowRight size={26} />
            </button>
          </div>,
          document.body,
        )}
    </section>
  )
}

function EventPhotoButton({ photo, index, onOpen }) {
  return (
    <button
      className="event-photo-button"
      type="button"
      aria-label={tr('Xem {0} {1}', photo.groupLabel.toLowerCase(), index + 1)}
      style={{ '--photo-aspect': `${photo.width} / ${photo.height}` }}
      onClick={onOpen}
    >
      <OptimizedImage
        src={photo.src}
        alt={photo.alt}
        loading={index < 8 ? 'eager' : 'lazy'}
        width={photo.width}
        height={photo.height}
        sizes="(max-width: 640px) 92vw, (max-width: 1100px) 44vw, 30vw"
      />
    </button>
  )
}

function CarePage({ onNavigate }) {
  return (
    <section className="luxury-page section care-page">
      <PageSections
        route="care"
        slots={{
          intro: (
            <>
              <div className="luxury-page-hero care-hero reveal-up">
                <div>
                  {!site.care.hideTitle && <h1>{site.care.title}</h1>}
                  <p>{site.care.intro}</p>
                  <ShopLink
                    to="/concierge"
                    className="button secondary"
                    onClick={() => onNavigate('/concierge')}
                  >
                    {care.cta}
                  </ShopLink>
                </div>
                <ProductImageFrame
                  src={site.care.image}
                  alt={tr('Hoa tai ngọc xanh được chụp cận chất liệu')}
                  className="care-hero-image"
                  loading="eager"
                  sizes="(max-width: 860px) 100vw, 38vw"
                />
              </div>
            </>
          ),
          checklist: (
            <>
              <div className="care-checklist reveal-stagger">
                {care.checklist.map(({ title, text }, i) => (
                  <article className="care-note" key={i}>
                    <CheckCircle2 size={18} />
                    <div>
                      <h2>{title}</h2>
                      <p>{text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ),
          steps: (
            <>
              <div className="care-ritual reveal-up">
                <h2>{site.care.subtitle}</h2>
                <ol>
                  {care.steps.map(({ text }, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ol>
              </div>
            </>
          ),
        }}
      />
    </section>
  )
}

function AboutPage({ onNavigate }) {
  return (
    <>
      <PageSections
        route="about"
        slots={{
          intro: (
            <>
              <section className="luxury-page section about-page">
                <div className="luxury-page-hero about-hero reveal-up">
                  <div>
                    {!site.about.hideTitle && <h1>{site.about.title}</h1>}
                    <p>{site.about.intro.replaceAll('{name}', () => BRAND_NAME)}</p>
                    <ShopLink to="/concierge" className="text-link" onClick={() => onNavigate('/concierge')}>
                      {localized(defaultsFor(sourceSite, 'about')).cta}{' '}
                      <ArrowRight className="motion-cue" size={16} />
                    </ShopLink>
                  </div>
                  <ProductImageFrame
                    src={site.about.image}
                    alt={tr('Chuỗi ngọc xanh phối mặt của {0}', BRAND_NAME)}
                    className="about-hero-image"
                    loading="eager"
                    sizes="(max-width: 860px) 100vw, 38vw"
                  />
                </div>
              </section>
            </>
          ),
          story: (
            <>
              <StoryBand />
            </>
          ),
        }}
      />
    </>
  )
}

function ProductDepthScene({ product, onExplore, onSelect }) {
  const sceneRef = useRef(null)
  const videoRef = useRef(null)

  useEffect(() => {
    const root = sceneRef.current
    const video = videoRef.current
    if (!root || !video || appearance.homeLayout === 'split' || prefersReducedMotion()) return

    const getProgress = () => {
      const rect = root.getBoundingClientRect()
      const stickyOffset = window.innerWidth <= 760 ? 64 : 68
      const range = Math.max(1, rect.height - window.innerHeight)
      return clamp((stickyOffset - rect.top) / range, 0, 1)
    }

    let rafId = 0
    const syncVideoToScroll = () => {
      const progress = getProgress()
      const eased = 1 - Math.pow(1 - progress, 3)
      root.style.setProperty('--depth-progress', eased.toFixed(3))
      root.style.setProperty('--depth-video-scale', (1.01 + eased * 0.035).toFixed(3))
      root.style.setProperty('--depth-focus-x', `${(70 - eased * 14).toFixed(2)}%`)
      root.style.setProperty('--depth-vignette-opacity', (0.25 + eased * 0.32).toFixed(3))
      root.style.setProperty('--depth-sheen-opacity', (0.34 + eased * 0.24).toFixed(3))
      root.style.setProperty('--depth-sheen-x', `${((eased - 0.5) * 10).toFixed(2)}%`)

      if (Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = clamp(eased * video.duration, 0, Math.max(0, video.duration - 0.04))
        if (Math.abs(video.currentTime - targetTime) > 0.035) {
          video.currentTime = targetTime
        }
      }

      rafId = 0
    }

    const requestSync = () => {
      if (rafId) return
      rafId = requestAnimationFrame(syncVideoToScroll)
    }

    video.pause()
    video.load()
    requestSync()
    video.addEventListener('loadedmetadata', requestSync)
    window.addEventListener('scroll', requestSync, { passive: true })
    window.addEventListener('resize', requestSync, { passive: true })

    return () => {
      video.removeEventListener('loadedmetadata', requestSync)
      window.removeEventListener('scroll', requestSync)
      window.removeEventListener('resize', requestSync)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <section className="depth-scene cinematic-hero" id="top" ref={sceneRef} aria-label={BRAND_NAME}>
      <div className="depth-stage">
        <div className="depth-video-frame" aria-hidden="true">
          <video
            ref={videoRef}
            src={HOMEPAGE_DEPTH_VIDEO}
            poster={HOMEPAGE_DEPTH_POSTER}
            muted
            playsInline
            preload="metadata"
          />
          <span className="depth-video-sheen" />
          <span className="depth-progress">
            <span />
          </span>
        </div>
        <div className="depth-copy">
          {!site.home.hideTitle && <h1>{site.home.title}</h1>}
          <p>{site.home.intro}</p>
          <div className="hero-actions reveal-stagger">
            <ShopLink to="/collection" className="button hero-cta" onClick={onExplore}>
              {site.home.cta}
            </ShopLink>
          </div>
        </div>
        {product && (
          <ShopLink
            to={'/product/' + product.id}
            className="hero-product-glimpse"
            onClick={() => onSelect(product)}
          >
            <ProductImageFrame
              src={product.previewImage}
              alt={product.name}
              className="hero-glimpse-image"
              sizes="112px"
            />
            <span>
              <small>{tr(product.category)}</small>
              <strong>{product.name}</strong>
              <Availability product={product} />
            </span>
            <ArrowRight size={15} />
          </ShopLink>
        )}
      </div>
    </section>
  )
}

function NotFoundPage({ onNavigate, unavailable }) {
  return (
    <section className="section not-found-page">
      <div className="section-heading reveal-up">
        <div>
          <p className="section-kicker">{tr('Không tìm thấy')}</p>
          <h1>{unavailable ? tr('Sản phẩm không còn hiển thị') : tr('Không tìm thấy trang này')}</h1>
        </div>
      </div>
      <p className="collection-note reveal-up">
        {tr(
          'Trang này không còn trong bộ sưu tập. Bạn có thể quay về trang chủ hoặc khám phá các thiết kế hiện có.',
        )}
      </p>
      <div className="section-cta-row">
        <ShopLink to="/" className="button primary" onClick={() => onNavigate('/')}>
          {tr('Trang chủ')}
        </ShopLink>
        <ShopLink to="/collection" className="button secondary" onClick={() => onNavigate('/collection')}>
          {tr('Khám phá bộ sưu tập')}
        </ShopLink>
      </div>
    </section>
  )
}

function Header({
  onLanguage,
  query,
  setQuery,
  searchOpen,
  setSearchOpen,
  menuOpen,
  setMenuOpen,
  onNavigate,
  showSearch,
  currentRoute,
}) {
  const visible = site.menu.filter((m) => m.visible)
  const nav = visible.filter((m) => !visible.some((parent) => parent.route === m.parent))
  function menuItems(mobile) {
    const link = (m) => (
      <ShopLink
        to={m.path}
        key={m.path}
        className={(mobile ? 'mobile-menu-link ' : '') + (currentRoute === m.route ? 'is-active' : '')}
        aria-current={currentRoute === m.route ? 'page' : undefined}
        onClick={(e) => {
          e.currentTarget.closest('details')?.removeAttribute('open')
          onNavigate(m.path)
        }}
      >
        {m.label}
        {mobile && <ArrowRight size={18} />}
      </ShopLink>
    )
    return nav.map((m) => {
      const children = visible.filter((child) => child.parent === m.route)
      return children.length ? (
        <details
          className="subnav"
          key={m.route}
          onBlur={(e) => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
          }}
        >
          <summary>{m.label} ▾</summary>
          <div>{[m, ...children].map(link)}</div>
        </details>
      ) : (
        link(m)
      )
    })
  }

  return (
    <header className="site-header">
      <ShopLink
        to="/"
        className="brand brand-image-link"
        onClick={() => onNavigate('/')}
        aria-label={tr('{0} home', BRAND_NAME)}
      >
        <img className="brand-logo" src={BRAND_LOGO} alt="" aria-hidden="true" />
      </ShopLink>
      <nav className="desktop-nav" aria-label={tr('Chính')}>
        {menuItems(false)}
      </nav>
      <div className="header-actions">
        <label className="language-picker">
          <Languages size={17} aria-hidden="true" />
          <span>{language === 'zh' ? '繁中' : language === 'zh-CN' ? '简中' : language.toUpperCase()}</span>
          <ChevronDown size={14} aria-hidden="true" />
          <select aria-label={tr('Ngôn ngữ')} value={language} onChange={(e) => onLanguage(e.target.value)}>
            {languages.map(([id, name]) => (
              <option key={id} value={id} lang={languageTag[id]}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {showSearch && (
          <>
            {searchOpen && (
              <label className="search-field">
                <Search size={16} />
                <input
                  autoFocus
                  value={query}
                  aria-label={tr('Tìm trong bộ sưu tập')}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            )}
            <button
              className="icon-button"
              aria-label={searchOpen ? tr('Đóng tìm kiếm') : tr('Mở tìm kiếm')}
              onClick={() => setSearchOpen((value) => !value)}
            >
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>
          </>
        )}
      </div>
      <button
        className="icon-button mobile-only menu-trigger"
        aria-label={tr('Mở menu')}
        onClick={() => setMenuOpen(true)}
      >
        <Menu size={24} />
      </button>
      {menuOpen && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label={tr('Menu')}>
          <div className="mobile-menu-top">
            <span className="brand mobile-brand">
              <img className="brand-logo" src={BRAND_LOGO} alt={BRAND_NAME} />
            </span>
            <button className="icon-button" aria-label={tr('Đóng menu')} onClick={() => setMenuOpen(false)}>
              <X size={22} />
            </button>
          </div>
          {menuItems(true)}
        </div>
      )}
    </header>
  )
}

function Collection({
  subgroup,
  setSubgroup,
  products,
  totalCount,
  query,
  setQuery,
  categories,
  origins,
  colors,
  metals,
  moods,
  selectedCategory,
  setSelectedCategory,
  selectedOrigin,
  setSelectedOrigin,
  selectedColor,
  setSelectedColor,
  selectedMetal,
  setSelectedMetal,
  selectedMood,
  setSelectedMood,
  sortMode,
  setSortMode,
  onSelect,
  onClearSearch,
}) {
  const children = catalog.find((c) => c.name === selectedCategory)?.children || []
  const collectionRef = useRef(null)
  const activeFilterCount = [
    query,
    selectedCategory !== ALL_FILTER,
    subgroup !== ALL_FILTER,
    selectedOrigin !== ALL_FILTER,
    selectedColor !== ALL_FILTER,
    selectedMetal !== ALL_FILTER,
    selectedMood !== ALL_FILTER,
    sortMode !== 'featured',
  ].filter(Boolean).length
  const showOriginFilter = origins.length > 2
  const extraCount =
    [selectedColor, selectedMetal, selectedMood, selectedOrigin].filter((v) => v !== ALL_FILTER).length +
    Number(sortMode !== 'featured')
  const extraOnPhone =
    ['color', 'metal', 'mood', 'sort'].some(mobile) || (showOriginFilter && mobile('origin'))
  const isEditorialView = products.length > 0 && activeFilterCount === 0 && sortMode === 'featured'
  const isCategoryView = selectedCategory !== ALL_FILTER
  const editorialLead = isEditorialView
    ? products.find((product) => product.id === site.lead) || products[0]
    : null
  const editorialGroups = useMemo(() => {
    if (!isEditorialView) return []
    return categories
      .filter((category) => category !== ALL_FILTER)
      .map((category) => ({
        category,
        items: products.filter(
          (product) => product.category === category && product.id !== editorialLead?.id,
        ),
      }))
      .filter((group) => group.items.length > 0)
  }, [categories, editorialLead?.id, isEditorialView, products])
  const collectionStats = [
    [tr('Thiết kế'), `${totalCount}`],
    [tr('Hiển thị'), `${products.length}`],
    [tr('Bộ lọc'), activeFilterCount ? `${activeFilterCount}` : tr('Tất cả')],
    [tr('Góc nhìn'), tr('Ảnh & video')],
  ]
  const collectionTitle = isCategoryView ? tr(selectedCategory) : site.collection.title
  const collectionCopy = isCategoryView ? site.collection.category : site.collection.intro
  const categoryGuide = isCategoryView ? CATEGORY_GUIDES[selectedCategory] : null

  useEffect(() => {
    const root = collectionRef.current
    if (!root || prefersReducedMotion()) return

    const items = Array.from(
      root.querySelectorAll('.collection-feature, .category-product-card, .product-card'),
    )
    if (!items.length) return

    animate(items, {
      opacity: [0, 1],
      translateY: [18, 0],
      filter: ['blur(8px)', 'blur(0px)'],
      duration: 420,
      easing: 'outCubic',
      delay: stagger(34),
    })
  }, [visibleProductsKey(products), isEditorialView])

  return (
    <section className="collection section" id="collection" ref={collectionRef}>
      <PageSections
        route="collection"
        slots={{
          intro: (
            <>
              <div className="section-heading reveal-up">
                <div>{!site.collection.hideTitle && <h1>{collectionTitle}</h1>}</div>
                <button className="text-link" onClick={onClearSearch} disabled={!activeFilterCount}>
                  {activeFilterCount ? tr('Tất cả') : tr('Toàn bộ')}{' '}
                  <ArrowRight className="motion-cue" size={16} />
                </button>
              </div>
              <p className="collection-note reveal-up">{collectionCopy}</p>
            </>
          ),
          counts: (
            <>
              <div className="collection-summary reveal-up" aria-label={tr('Tóm tắt bộ sưu tập')}>
                {collectionStats.map(([label, value]) => (
                  <span key={label}>
                    <strong>{value}</strong>
                    <small>{label}</small>
                  </span>
                ))}
              </div>
            </>
          ),
          filters: (
            <>
              <div className="collection-tools reveal-up">
                <label className={'collection-search' + (mobile('search') ? '' : ' phone-hide')}>
                  <Search size={17} />
                  <span>{filters.search}</span>
                  <input
                    value={query}
                    aria-label={tr('Tìm thiết kế trong bộ sưu tập')}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <div
                  className={'filter-group' + (mobile('category') ? '' : ' phone-hide')}
                  aria-label={tr('Lọc theo dòng sản phẩm')}
                >
                  <span className="filter-label">
                    <Filter size={16} />
                    {filters.category}
                  </span>
                  <div className="filter-chips">
                    {categories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        className={category === selectedCategory ? 'filter-chip is-active' : 'filter-chip'}
                        onClick={() => setSelectedCategory(category)}
                        aria-current={category === selectedCategory ? 'page' : undefined}
                      >
                        {category === ALL_FILTER ? tr('Tất cả') : tr(category)}
                      </button>
                    ))}
                  </div>
                </div>
                {children.length > 0 && (
                  <FilterChipGroup
                    alwaysVisible={mobile('child')}
                    icon={<Filter size={16} />}
                    label={filters.child}
                    options={[ALL_FILTER, ...children]}
                    value={subgroup}
                    onChange={setSubgroup}
                  />
                )}
                <details className={'extra-filters' + (extraOnPhone ? '' : ' phone-hide')}>
                  <summary>
                    <SlidersHorizontal size={16} /> {tr('Bộ lọc')}
                    {extraCount > 0 && ' (' + extraCount + ')'}
                    <ChevronDown size={16} />
                  </summary>
                  <div className="extra-options">
                    <FilterChipGroup
                      icon={<Gem size={16} />}
                      label={filters.color}
                      alwaysVisible={mobile('color')}
                      options={colors}
                      optionLabel={(option) => colourLabel(option, language)}
                      value={selectedColor}
                      onChange={setSelectedColor}
                      allLabel={tr('Tất cả')}
                    />
                    <FilterChipGroup
                      icon={<BadgeCheck size={16} />}
                      label={filters.metal}
                      alwaysVisible={mobile('metal')}
                      options={metals}
                      value={selectedMetal}
                      onChange={setSelectedMetal}
                      allLabel={tr('Tất cả')}
                    />
                    <FilterChipGroup
                      icon={<Sparkles size={16} />}
                      label={filters.mood}
                      alwaysVisible={mobile('mood')}
                      options={moods}
                      value={selectedMood}
                      onChange={setSelectedMood}
                      allLabel={tr('Tất cả')}
                    />
                    {showOriginFilter && (
                      <div
                        className={'filter-group' + (mobile('origin') ? '' : ' phone-hide')}
                        aria-label={tr('Lọc theo bộ sưu tập')}
                      >
                        <span className="filter-label">
                          <MapPin size={16} />
                          {filters.origin}
                        </span>
                        <div className="filter-chips">
                          {origins.map((origin) => (
                            <button
                              key={origin}
                              type="button"
                              className={origin === selectedOrigin ? 'filter-chip is-active' : 'filter-chip'}
                              onClick={() => setSelectedOrigin(origin)}
                            >
                              {origin === ALL_FILTER ? tr('Tất cả') : tr(origin)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <label className={'sort-control' + (mobile('sort') ? ' phone-show' : '')}>
                      <SlidersHorizontal size={16} />
                      <span>{filters.sort}</span>
                      <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                        <option value="featured">
                          {language === 'vi' ? tr('Nổi bật') : tr('Thiết kế nổi bật')}
                        </option>
                        <option value="name">{tr('Tên A-Z')}</option>
                        <option value="category">{tr('Dòng sản phẩm')}</option>
                      </select>
                    </label>
                  </div>
                </details>
              </div>
              <p className="collection-result-count">
                {tr('{0} / {1} thiết kế', products.length, totalCount)}
              </p>
            </>
          ),
          guide: <>{categoryGuide && <CategoryGuide category={selectedCategory} guide={categoryGuide} />}</>,
          catalog: (
            <>
              {products.length === 0 ? (
                <div className="empty-state">
                  <p>{tr('Chưa có thiết kế nào khớp với lựa chọn này.')}</p>
                  <button className="button secondary" onClick={onClearSearch}>
                    {tr('Xem tất cả')}
                  </button>
                </div>
              ) : isEditorialView ? (
                <div className="collection-editorial">
                  <FeaturedProductPanel product={editorialLead} onSelect={onSelect} />
                  <div className="category-sections reveal-stagger">
                    {editorialGroups.map((group) => (
                      <CategoryProductRow
                        key={group.category}
                        category={group.category}
                        products={group.items}
                        onSelect={onSelect}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  className="product-grid collection-focus-grid reveal-stagger parallax-layer"
                  data-parallax-speed="0.16"
                  data-parallax-axis="y"
                  data-parallax-direction="reverse"
                  data-parallax-depth="0.9"
                  data-parallax-rotate="0.08"
                  data-parallax-rotate-axis="both"
                >
                  {products.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      depthIndex={index}
                      onSelect={() => onSelect(product)}
                    />
                  ))}
                </div>
              )}
            </>
          ),
        }}
      />
    </section>
  )
}

const visibleProductsKey = (items) => items.map((product) => product.id).join('|')

function CategoryGuide({ category, guide }) {
  return (
    <aside className="category-guide reveal-up" aria-label={tr('Gợi ý chọn {0}', tr(category).toLowerCase())}>
      <div>
        <p className="section-kicker">{tr(category)}</p>
        <h2>{guide.title}</h2>
        <p>{guide.text}</p>
      </div>
      <ul>
        {guide.points.filter(Boolean).map((point) => (
          <li key={point}>
            <CheckCircle2 size={16} />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

function FilterChipGroup({
  alwaysVisible = false,
  icon,
  label,
  options,
  value,
  onChange,
  optionLabel = tr,
  allLabel = tr('Tất cả'),
}) {
  if (!options?.length) return null

  return (
    <div
      className={alwaysVisible ? 'filter-group' : 'filter-group compact-filter'}
      aria-label={tr('Lọc theo {0}', label.toLowerCase())}
    >
      <span className="filter-label">
        {icon}
        {label}
      </span>
      <div className="filter-chips">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={option === value ? 'filter-chip is-active' : 'filter-chip'}
            onClick={() => onChange(option)}
            aria-pressed={option === value}
          >
            {option === ALL_FILTER ? allLabel : optionLabel(option)}
          </button>
        ))}
      </div>
    </div>
  )
}

function FeaturedProductPanel({ product, onSelect }) {
  if (!product) return null
  const mediaStats = getProductMediaStats(product)

  return (
    <ShopLink to={'/product/' + product.id} className="collection-feature" onClick={() => onSelect(product)}>
      <ProductImageFrame
        src={product.previewImage}
        alt={product.name}
        className="collection-feature-image"
        loading="eager"
        sizes="(max-width: 860px) 100vw, 58vw"
      />
      <span className="collection-feature-copy">
        <small>{tr(product.category)}</small>
        <strong>{product.name}</strong>
        <Availability product={product} />
        <span>{product.shortDescription}</span>
        <em>{mediaStats.summary}</em>
      </span>
    </ShopLink>
  )
}

function CategoryProductRow({ category, products, onSelect }) {
  return (
    <section className="category-section" aria-label={tr(category)}>
      <div className="category-section-heading">
        <h2>
          <a href={localizedPath(publicPath(getCategoryPath(category)))}>{tr(category)}</a>
        </h2>
        <span>{products.length}</span>
      </div>
      <div className="category-product-row">
        {products.map((product) => (
          <ShopLink
            to={'/product/' + product.id}
            key={product.id}
            className="category-product-card"
            data-testid={`category-product-${product.id}`}
            onClick={() => onSelect(product)}
          >
            <ProductImageFrame
              src={product.previewImage}
              alt={product.name}
              className="category-product-image"
              sizes="(max-width: 860px) 45vw, 18vw"
            />
            <span>{product.name}</span>
          </ShopLink>
        ))}
      </div>
    </section>
  )
}

const OptimizedImage = forwardRef(function OptimizedImage(
  { src, alt, className, loading = 'lazy', decoding = 'async', width, height, sizes, fetchPriority },
  ref,
) {
  const [isLoaded, setIsLoaded] = useState(false)
  const optimizedSrcSet = import.meta.env.MODE === 'dashboard' ? '' : getOptimizedImageSrcSet(src)

  return (
    <picture className={`media-picture ${isLoaded ? 'is-loaded' : ''}`}>
      {optimizedSrcSet && <source type="image/avif" srcSet={optimizedSrcSet} sizes={sizes} />}
      <img
        ref={ref}
        className={className}
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        width={width}
        height={height}
        sizes={sizes}
        fetchPriority={fetchPriority}
        onLoad={() => setIsLoaded(true)}
      />
    </picture>
  )
})

function ProductImageFrame({
  src,
  alt,
  className = 'product-image',
  loading = 'lazy',
  sizes = '(max-width: 860px) 45vw, 25vw',
}) {
  const mediaId = src?.match(/cnp-\d{3}/)?.[0]
  const frameClassName = mediaId ? `${className} media-${mediaId}` : className

  return (
    <span className={frameClassName}>
      <OptimizedImage src={src} alt={alt} loading={loading} width="900" height="776" sizes={sizes} />
    </span>
  )
}

function ProductCard({ product, active = false, onSelect, depthIndex = 0 }) {
  const cardTilt = usePointerTilt({ intensity: 12, lift: 6 })
  const cardDepth = `${6 + (depthIndex % 3) * 8}px`
  const mediaStats = getProductMediaStats(product)

  return (
    <ShopLink
      to={'/product/' + product.id}
      className={`product-card reveal-card ${active ? 'is-active' : ''}`}
      data-testid={`product-card-${product.id}`}
      style={{ '--card-depth': cardDepth, '--card-angle': `${depthIndex % 2 ? '-1.25deg' : '0.9deg'}` }}
      onClick={onSelect}
      onPointerMove={cardTilt.onPointerMove}
      onPointerLeave={cardTilt.onPointerLeave}
    >
      <span className="product-card-media">
        <ProductImageFrame src={product.previewImage} alt={product.name} />
        <span className="product-media-badge">
          <Camera size={14} />
          {mediaStats.summary}
        </span>
      </span>
      <span className="product-copy">
        <span className="product-kicker">{tr(product.category)}</span>
        <strong>{product.name}</strong>
        <Availability product={product} />
      </span>
    </ShopLink>
  )
}

function DetailSection({ product, matchedProducts, onSelect, onBack }) {
  const mediaItems = useMemo(() => createProductMedia(product), [product])
  const mediaStats = useMemo(() => getProductMediaStats(product), [product])
  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const activeMedia = mediaItems[activeMediaIndex] || mediaItems[0]
  const mainMediaRef = useRef(null)
  const sectionHeadingRef = useRef(null)
  const detailSectionRef = useRef(null)

  useEffect(() => {
    setActiveMediaIndex(0)
  }, [product.id])

  useEffect(() => {
    const root = detailSectionRef?.current
    if (!root || prefersReducedMotion()) return

    animate(root.querySelector('.detail-gallery'), {
      opacity: [0, 1],
      translateX: [-18, 0],
      rotateY: [-4, 0],
      translateZ: [18, 0],
      duration: 560,
      easing: 'outCubic',
    })

    animate(root.querySelector('.detail-copy'), {
      opacity: [0, 1],
      translateY: [26, 0],
      rotateX: [4, 0],
      translateZ: [18, 0],
      duration: 540,
      easing: 'outCubic',
    })

    const specRows = Array.from(root.querySelectorAll('.detail-disclosure'))
    if (specRows.length) {
      animate(specRows, {
        opacity: [0, 1],
        filter: ['blur(6px)', 'blur(0px)'],
        translateX: [14, 0],
        rotateY: [2.5, 0],
        duration: 360,
        easing: 'outCubic',
        delay: stagger(60),
      })
    }

    if (sectionHeadingRef.current) {
      animate(sectionHeadingRef.current, {
        opacity: [0, 1],
        translateY: [12, 0],
        duration: 420,
        easing: 'outCubic',
      })
    }
  }, [product.id, detailSectionRef])

  useEffect(() => {
    if (!mainMediaRef.current || prefersReducedMotion()) return

    animate(mainMediaRef.current, {
      opacity: [0, 1],
      scale: [0.97, 1],
      duration: 320,
      easing: 'outCubic',
    })
  }, [activeMedia])

  useEffect(() => {
    const mediaElement = mainMediaRef.current
    if (activeMedia?.type !== 'video' || !mediaElement) return undefined

    mediaElement.muted = true
    mediaElement.loop = true
    mediaElement.playsInline = true

    const playPromise = mediaElement.play()
    if (playPromise?.catch) {
      playPromise.catch(() => {})
    }

    return () => {
      mediaElement.pause()
    }
  }, [activeMedia])

  const detailFacts = [
    [BadgeCheck, labels.code, product.id.toUpperCase()],
    [Gem, labels.materials, product.materials],
    [Camera, labels.views, formatMediaCount(mediaItems)],
    [Clock3, labels.service, product.availability],
  ]
  const detailSections = [
    [labels.materials, product.materials],
    ...(product.priceNote ? [[labels.price, product.priceNote]] : []),
    [
      labels.size,
      [product.sizeNote, product.availability]
        .filter(Boolean)
        .map((text) => (/[.!?。！？]$/.test(text) ? text : text + (chinese ? '。' : '.')))
        .join(chinese ? '' : ' '),
    ],
    [labels.meaning, product.meaning],
    [labels.inspection, product.inspection],
    [labels.care, [product.care, product.shippingNote].filter(Boolean).join(chinese ? '' : ' ')],
  ]
  const hasProductVideos = mediaStats.videoCount > 0
  const inquiryHref = getProductInquiryHref(product)
  const mediaNoteCopy = hasProductVideos
    ? tr('Xem bề mặt, độ bóng và dáng đeo.')
    : tr('Có thể yêu cầu thêm góc cận.')
  const assuranceItems = [
    [Images, labels.views, mediaNoteCopy],
    [ClipboardCheck, labels.observe, product.inspection],
    [Ruler, labels.fit, product.sizeNote],
    [PackageCheck, labels.pack, product.shippingNote],
  ]
  const consultationSteps = details.steps.map((item) => item.text)

  return (
    <section className="detail section" id="detail" ref={detailSectionRef}>
      <button className="back-link" onClick={onBack}>
        <ChevronLeft size={16} /> {tr('Bộ sưu tập')}
      </button>
      <PageSections
        route="product"
        product={product}
        slots={{
          details: (
            <>
              <div className="detail-layout reveal-stagger" ref={sectionHeadingRef}>
                <div
                  className="detail-gallery parallax-layer"
                  data-parallax-speed="0.18"
                  data-parallax-axis="y"
                  data-parallax-direction="normal"
                  data-parallax-depth="0.7"
                  data-parallax-rotate="0.06"
                  data-parallax-rotate-axis="both"
                >
                  <div className="thumb-rail">
                    {mediaItems.map((media, index) => (
                      <button
                        key={getMediaKey(media)}
                        className={
                          index === activeMediaIndex ? 'thumb media-thumb is-active' : 'thumb media-thumb'
                        }
                        onClick={() => setActiveMediaIndex(index)}
                        aria-pressed={index === activeMediaIndex}
                        aria-label={`${media.type === 'video' ? tr('Xem video tự phát') : tr('Xem trước hình')} ${product.name}: ${media.label}`}
                        type="button"
                      >
                        <OptimizedImage
                          src={media.poster || media.src}
                          alt=""
                          loading="lazy"
                          width="220"
                          height="220"
                          sizes="88px"
                        />
                        {media.type === 'video' && (
                          <span className="thumb-play" aria-hidden="true">
                            <Play size={16} />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  <figure
                    className={`main-image main-media ${activeMedia.type === 'video' ? 'is-video' : ''}`}
                  >
                    <div className="media-toolbar" aria-label={tr('Góc nhìn sản phẩm')}>
                      <span>
                        <Images size={15} />
                        {tr('{0} ảnh', mediaStats.imageCount)}
                      </span>
                      {mediaStats.videoCount > 0 && (
                        <span>
                          <Video size={15} />
                          {mediaStats.videoLabel}
                        </span>
                      )}
                    </div>
                    {activeMedia.type === 'video' ? (
                      <video
                        ref={mainMediaRef}
                        className="main-image-photo"
                        src={activeMedia.src}
                        poster={activeMedia.poster}
                        key={getMediaKey(activeMedia)}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={`${product.name} - ${activeMedia.label}`}
                      />
                    ) : (
                      <OptimizedImage
                        ref={mainMediaRef}
                        className="main-image-photo"
                        src={activeMedia.src}
                        alt={`${product.name} - ${activeMedia.label}`}
                        key={getMediaKey(activeMedia)}
                        loading="eager"
                        decoding="async"
                        fetchPriority="high"
                        width="1200"
                        height="1200"
                        sizes="(max-width: 860px) 100vw, 58vw"
                      />
                    )}
                    <figcaption className="media-caption">
                      <span>{activeMedia.label}</span>
                      {activeMedia.type === 'video' && activeMedia.duration && (
                        <small>{activeMedia.duration}</small>
                      )}
                    </figcaption>
                  </figure>
                  <p className="media-context">{activeMedia.description}</p>
                </div>
                <article className="detail-copy">
                  <p className="detail-category">{tr(product.category)}</p>
                  <h1
                    data-testid="detail-title"
                    className={/[^\s]{13,}/.test(product.name) ? 'long-name' : undefined}
                  >
                    {product.name}
                  </h1>
                  <Availability product={product} />
                  <p className="detail-intro">{product.fullDescription}</p>
                  <div className="detail-facts" aria-label={tr('Thông tin nhanh')}>
                    {detailFacts.map(([Icon, label, value]) => (
                      <span key={label}>
                        <Icon size={16} />
                        <small>{label}</small>
                        <strong>{value}</strong>
                      </span>
                    ))}
                  </div>
                  <div className="detail-highlights">
                    {(product.highlights || []).map((highlight) => (
                      <span key={highlight}>
                        <CheckCircle2 size={16} />
                        {highlight}
                      </span>
                    ))}
                  </div>
                  <div className="detail-actions reveal-stagger">
                    <a className="button primary wide" href={inquiryHref}>
                      {CONTACT_ACTION_LABEL} <ContactIcon size={18} />
                    </a>
                    <ChatLinks text={inquiryBody(product)} />
                  </div>
                </article>
              </div>
            </>
          ),
          information: (
            <>
              <div className="detail-information-grid reveal-stagger">
                <div className="detail-assurance-panel">
                  <div className="detail-assurance-heading">
                    <p className="section-kicker">{details.label}</p>
                    <h2>{details.subtitle}</h2>
                  </div>
                  <div className="detail-assurance-grid">
                    {assuranceItems.map(([Icon, title, text]) => (
                      <article className="detail-assurance-item" key={title}>
                        <Icon size={17} />
                        <div>
                          <strong>{title}</strong>
                          <p>{text}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
                <div className="detail-spec-panel">
                  <div className="detail-disclosures">
                    {detailSections.map(([title, value], index) => (
                      <DisclosureItem key={title} title={title} defaultOpen={index === 0}>
                        {value}
                      </DisclosureItem>
                    ))}
                  </div>
                  <div className="detail-consultation-mini">
                    <strong>{details.stepTitle}</strong>
                    <ol>
                      {consultationSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </>
          ),
          related: (
            <>
              <div
                className="media-related related-only parallax-layer"
                data-parallax-speed="0.12"
                data-parallax-axis="y"
                data-parallax-direction="reverse"
                data-parallax-depth="0.5"
                data-parallax-rotate="0.05"
                data-parallax-rotate-axis="x"
              >
                <div className="related">
                  <h3>{details.related}</h3>
                  <div className="match-set detail-match-set">
                    {matchedProducts.map((match) => (
                      <MatchProductCard
                        key={match.product.id}
                        item={match.product}
                        reason={match.reason}
                        signals={match.signals}
                        onSelect={onSelect}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </>
          ),
        }}
      />
    </section>
  )
}

function DisclosureItem({ title, children, defaultOpen = false }) {
  return (
    <details className="detail-disclosure" open={defaultOpen}>
      <summary>
        <span>{title}</span>
        <ChevronDown size={18} />
      </summary>
      <p>{children}</p>
    </details>
  )
}

function MatchProductCard({ item, reason, signals = [], onSelect }) {
  return (
    <ShopLink to={'/product/' + item.id} className="match-product-card" onClick={() => onSelect(item)}>
      <ProductImageFrame
        src={item.previewImage}
        alt={item.name}
        className="match-product-image"
        sizes="(max-width: 860px) 44vw, 16vw"
      />
      <span>
        <small>{getCategorySlotLabel(item.category)}</small>
        <strong>{item.name}</strong>
        <Availability product={item} />
        <em>{reason}</em>
        {signals.length > 0 && (
          <span className="match-signal-row" aria-label={tr('Lý do phối hợp')}>
            {signals.slice(0, 3).map((signal) => (
              <b key={`${item.id}-${signal.label}-${signal.value}`}>
                {signal.label}: {signal.value}
              </b>
            ))}
          </span>
        )}
      </span>
    </ShopLink>
  )
}

function TrustBand({ compact = false }) {
  return (
    <section className={`trust-band section reveal-stagger ${compact ? 'is-compact' : ''}`} id="trust">
      <div className="section-heading">
        <div>
          <p className="section-kicker">{home.trustLabel}</p>
          <h1>{home.trustTitle}</h1>
        </div>
      </div>
      <div className="trust-grid">
        {home.trust.map((value, index) => (
          <TrustCard key={index} index={index + 1} title={value.title} description={value.text} />
        ))}
      </div>
    </section>
  )
}

function TrustCard({ index, title, description }) {
  const trustTilt = usePointerTilt({ intensity: 8, lift: 6 })

  return (
    <article
      className="trust-card"
      onPointerMove={trustTilt.onPointerMove}
      onPointerLeave={trustTilt.onPointerLeave}
    >
      <span>{String(index).padStart(2, '0')}</span>
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  )
}

function AssuranceProcess({ compact = false }) {
  return (
    <section
      className={`assurance-process reveal-stagger ${compact ? 'is-compact' : ''}`}
      aria-label={tr('Quy trình tư vấn và xác nhận')}
    >
      <div className="assurance-process-heading">
        <p className="section-kicker">{tr('Quy trình tinh gọn')}</p>
        <h2>{tr('Xem. Chọn. Xác nhận.')}</h2>
      </div>
      <div className="assurance-process-steps">
        {TRUST_PROCESS_STEPS.map(([number, title, text]) => (
          <article key={number}>
            <span>{number}</span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function StoryBand() {
  const storyTilt = usePointerTilt({ intensity: 9, lift: 6 })

  return (
    <section className="story-band reveal-stagger" id="story">
      <span
        className="story-rail parallax-layer"
        data-parallax-speed="0.15"
        data-parallax-axis="y"
        data-parallax-rotate="0.14"
        data-parallax-rotate-axis="x"
        data-parallax-depth="0.7"
        aria-hidden="true"
      />
      <div
        className="story-image"
        data-parallax-speed="0.25"
        data-parallax-axis="x"
        data-parallax-depth="0.4"
        data-parallax-rotate="0.2"
        data-parallax-rotate-axis="both"
        onPointerMove={storyTilt.onPointerMove}
        onPointerLeave={storyTilt.onPointerLeave}
      >
        <OptimizedImage
          src={site.about.storyImage}
          alt={tr('Cận cảnh trang sức ngọc của {0}', BRAND_NAME)}
          loading="lazy"
          width="1200"
          height="840"
          sizes="(max-width: 860px) 100vw, 46vw"
        />
      </div>
      <div
        className="story-copy parallax-layer"
        data-parallax-speed="0.1"
        data-parallax-axis="x"
        data-parallax-direction="reverse"
        data-parallax-depth="0.35"
        data-parallax-rotate="0.1"
        data-parallax-rotate-axis="y"
      >
        <p className="section-kicker">{tr('Câu chuyện & tuyển chọn')}</p>
        <h2>{site.about.subtitle}</h2>
        <p>{site.about.text.replaceAll('{name}', () => BRAND_NAME)}</p>
        <div className="story-highlights">
          <p>
            <span>{tr('Dòng')}</span> {site.about.range}
          </p>
          <p>
            <span>{tr('Góc nhìn')}</span> {site.about.view}
          </p>
          <p>
            <span>{tr('Tư vấn')}</span> {site.about.consult}
          </p>
        </div>
        <a className="button secondary" href={CONTACT_HREF} {...CONTACT_LINK_PROPS}>
          {CONTACT_ACTION_LABEL}
        </a>
      </div>
    </section>
  )
}

function ContactBand() {
  const contactCards = [
    [MapPin, tr('Dòng sản phẩm'), contact.regions, null],
    [Mail, tr('Email'), contact.email, `mailto:${contact.email}`],
    ...(contact.phone ? [[Phone, tr('Điện thoại'), contact.phone, `tel:${contact.phone}`]] : []),
    ...(contact.zalo ? [[MessageCircle, tr('Tư vấn riêng'), 'Zalo', contact.zalo]] : []),
    ...(site.whatsapp ? [[MessageCircle, 'WhatsApp', 'WhatsApp', site.whatsapp]] : []),
    [Clock3, tr('Giờ làm việc'), contact.hours, null],
  ]
  const consultationSteps = contactPage.steps.map((item) => item.text)

  return (
    <section className="contact-page section reveal-up" id="contact">
      <PageSections
        route="contact"
        slots={{
          intro: (
            <>
              <div className="contact-hero">
                <p className="section-kicker">{contactPage.label}</p>
                {!site.contact.hideTitle && <h1>{site.contact.title}</h1>}
                <p>{site.contact.intro}</p>
                <a className="button primary contact-cta" href={CONTACT_HREF} {...CONTACT_LINK_PROPS}>
                  {CONTACT_ACTION_LABEL} <ContactIcon size={18} />
                </a>
              </div>
            </>
          ),
          contacts: (
            <>
              <div className="contact-card-grid">
                {contactCards.map(([Icon, title, value, href]) => {
                  const content = (
                    <>
                      <Icon size={22} />
                      <span>
                        <strong>{title}</strong>
                        <small>{value}</small>
                      </span>
                    </>
                  )

                  return href ? (
                    <a
                      key={title}
                      className="contact-item"
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noreferrer' : undefined}
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={title} className="contact-item">
                      {content}
                    </div>
                  )
                })}
              </div>
            </>
          ),
          steps: (
            <>
              <div className="consultation-flow">
                <div>
                  <p className="section-kicker">{contactPage.stepLabel}</p>
                  <h3>{contactPage.stepTitle}</h3>
                </div>
                <ol>
                  {consultationSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </>
          ),
          closing: (
            <>
              <div className="conversion-strip">
                <div>
                  <p>{site.contact.subtitle}</p>
                  <small>{site.contact.text}</small>
                </div>
              </div>
            </>
          ),
        }}
      />
    </section>
  )
}

function Footer({ onNavigate }) {
  return (
    <footer className="footer">
      <div>
        <div className="footer-brand-lockup">
          <img src={BRAND_SYMBOL} alt="" aria-hidden="true" />
          <strong>{BRAND_NAME}</strong>
        </div>
        <p>{site.contact.footer}</p>
      </div>
      <div className="footer-links">
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        {site.whatsapp && (
          <a href={site.whatsapp} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        )}
        {contact.zalo && (
          <a href={contact.zalo} target="_blank" rel="noreferrer">
            {contactPage.message}
          </a>
        )}
        <ShopLink to="/" onClick={() => onNavigate('/')}>
          {contactPage.back}
        </ShopLink>
      </div>
    </footer>
  )
}

export default App

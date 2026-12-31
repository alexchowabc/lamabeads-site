import dictionary from '../content/translations.json' with { type: 'json' }

export const languages = [
  ['vi', 'Tiếng Việt'],
  ['en', 'English'],
  ['zh', '繁體中文'],
  ['zh-CN', '简体中文'],
]
export const languageTag = { vi: 'vi-VN', en: 'en-US', zh: 'zh-TW', 'zh-CN': 'zh-CN' }
export function languageCode(code) {
  switch (code?.toLowerCase()) {
    case 'zh':
    case 'zh-tw':
    case 'zh-hant':
    case 'zh-hk':
      return 'zh'
    case 'zh-cn':
    case 'zh-hans':
      return 'zh-CN'
    case 'en':
      return 'en'
    default:
      return 'vi'
  }
}
// Keep the existing English and Simplified columns intact in saved drafts.
export const translationColumns = ['en', 'zh-CN', 'zh']
export const original = (text) => (Object.hasOwn(dictionary, text) ? dictionary[text] : ['', '', ''])
export const builtins = Object.keys(dictionary)

export function translator(site, code) {
  const index = translationColumns.indexOf(languageCode(code))
  const edits = new Map((site.translations || []).map(([source, ...values]) => [source, values]))
  return (source, ...args) => {
    if (!source || typeof source !== 'string') return source
    let text = source
    if (index !== -1) {
      const value = edits.get(source)?.[index]?.trim() || original(source)[index]
      if (value && placeholders(value) === placeholders(source)) text = value
      if (code === 'en' && args[0] === 1 && !edits.has(source)) {
        text = text.replace(
          /(photos|videos|events|moments)( in the light|\.?)$/,
          (_, noun, end) => noun.slice(0, -1) + end,
        )
      }
    }
    return args.length ? text.replace(/\{(\d+)\}/g, (token, n) => args[n] ?? token) : text
  }
}
export const placeholders = (value) => (value.match(/\{(?:name|\d+)\}/g) || []).sort().join(' ')

// Only human-readable fields can be translated. Keep links, media, IDs and matching keys intact.
const fields = new Set(
  'name label title intro text subtitle description cta featured seoTitle seoDescription category subcategory regions hours all trustLabel trustTitle browse listLabel step1 step2 step3 stepLabel stepTitle back message related range view consult footer heading alt shortDescription fullDescription materials meaning care highlights inspection origin availability priceNote sizeNote shippingNote duration color metal mood occasion weight points children options subject greeting request shortTitle detailTitle indexTitle eyebrow location date month detailLead indexLead galleryTitle galleryDescription sourceLabel groupLabel vi'.split(
    ' ',
  ),
)
// Optional fields may not have a Vietnamese phrase to use as a dictionary key.
// Only allow display strings, never URLs, identifiers, or data used for matching.
const optionalFields = [
  'seoTitle',
  'seoDescription',
  'alt',
  'heading',
  'cta',
  'duration',
  'description',
  'intro',
  'subtitle',
]
export function localOverrides(item, code) {
  const overrides = item?.localizedFields?.[code]
  if (!overrides || !translationColumns.includes(code)) return {}
  return Object.fromEntries(
    optionalFields
      .filter((key) => typeof overrides[key] === 'string' && overrides[key].trim())
      .map((key) => [key, overrides[key]]),
  )
}

export function mapCopy(value, visit, code, key = '', parent = '') {
  if (Array.isArray(value)) return value.map((v) => mapCopy(v, visit, code, key, parent))
  if (value && typeof value === 'object') {
    const result = Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        ['appearance', 'translations', 'statusFilters', 'aliases', 'localizedFields'].includes(k)
          ? v
          : mapCopy(v, visit, code, k, key),
      ]),
    )
    return code && value.localizedFields ? Object.assign(result, localOverrides(value, code)) : result
  }
  return typeof value === 'string' && (fields.has(key) || parent === 'filters' || parent === 'labels')
    ? visit(value, key)
    : value
}
export const defaultPhoto = (alt) =>
  alt?.startsWith('Khoảnh khắc sự kiện Châu Ngọc Phúc tại Hà Nội tháng 1/2026 - ')

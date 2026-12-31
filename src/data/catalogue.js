import { languages, translator } from './translations.js'

// Keep the descriptive colour intact. A two-tone piece belongs to both filters.
const shades = [
  ['green', /xanh|lục|ô liu/, 'Xanh lục', 'Green', '绿色', '綠色'],
  ['blue', /lam|dương|da trời/, 'Xanh lam', 'Blue', '蓝色', '藍色'],
  ['purple', /tím|lavender|oải hương/, 'Tím', 'Purple', '紫色', '紫色'],
  ['red', /đỏ|hồng phỉ/, 'Đỏ', 'Red', '红色', '紅色'],
  ['pink', /hồng(?! phỉ)/, 'Hồng', 'Pink', '粉色', '粉色'],
  ['amber', /vàng|cam|hổ phách|mật ong/, 'Vàng & cam', 'Yellow & orange', '黄色和橙色', '黃色和橙色'],
  ['brown', /nâu/, 'Nâu', 'Brown', '棕色', '棕色'],
  ['black', /đen/, 'Đen', 'Black', '黑色', '黑色'],
  ['white', /trắng|ngà|kem/, 'Trắng & kem', 'White & cream', '白色和米色', '白色和米色'],
  ['grey', /xám|bạc/, 'Xám & bạc', 'Grey & silver', '灰色和银色', '灰色和銀色'],
  ['other', null, 'Khác', 'Other', '其他', '其他'],
]
export function colourGroups(text = '') {
  const tone = text
    .toLowerCase()
    .normalize('NFC')
    .replace(/xanh (lam|dương|da trời)/g, '$1')
  const matches = shades.filter(([, re]) => re?.test(tone)).map(([id]) => id)
  return matches.length ? matches : ['other']
}
export function colourLabel(id, lang) {
  return shades.find(([key]) => key === id)?.[{ vi: 2, en: 3, 'zh-CN': 4, zh: 5 }[lang]]
}
export const moodKey = (s) => (s === 'thanh lịch' ? 'thanh nhã' : s)

export function searchKey(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/cnp[\s‐‑–—-]*(?=\d)/g, 'cnp')
    .replace(/\s+/g, ' ')
    .trim()
}

export function searchIndex(site, items) {
  const translate = languages.map(([code]) => translator(site, code))
  return new Map(
    items.map((p) => {
      const fields = [
        p.name,
        p.category,
        p.subcategory,
        p.origin,
        p.profile?.color,
        p.meaning,
        p.materials,
        p.shortDescription,
        ...(p.highlights || []),
      ].filter(Boolean)
      return [p.id, searchKey([p.id, ...translate.flatMap((t) => fields.map((v) => t(v)))].join(' '))]
    }),
  )
}

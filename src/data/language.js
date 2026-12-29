import { languageCode, languageTag } from './translations.js'
const key = 'cnp-shop-language'
export const hostedShop =
  import.meta.env?.MODE === 'dashboard' && globalThis.window?.location.pathname === '/published/store'
const preview = !hostedShop && globalThis.window?.name === 'cnp-preview'
function readLanguage() {
  if (typeof window === 'undefined') return 'vi'
  const requested = new URLSearchParams(location.search).get('lang')
  let code = languageCode(requested)
  try {
    const storage = preview ? sessionStorage : localStorage
    if (requested && (code !== 'vi' || requested === 'vi')) storage.setItem(key, code)
    else code = storage.getItem(key)
  } catch {}
  return languageCode(code)
}
export const language = readLanguage()
export const tag = languageTag[language]
export const chinese = language.startsWith('zh')
if (typeof document !== 'undefined') document.documentElement.lang = tag

export function localizedPath(path, code = language) {
  if (!path.startsWith('/') || path.startsWith('//')) return path
  const url = new URL(path, 'https://chaungocphuc.com')
  if (code !== 'vi' || globalThis.window?.location.search.match(/[?&]lang=/))
    url.searchParams.set('lang', code)
  if (preview && url.pathname === '/') url.searchParams.set('preview', '1')
  if (hostedShop) {
    if (url.pathname !== '/') url.searchParams.set('view', url.pathname)
    url.pathname = '/published/store'
  }
  return url.pathname + url.search + url.hash
}
export function changeLanguage(code) {
  const url = new URL(location.href)
  url.searchParams.set('lang', code)
  if (preview && url.pathname === '/') url.searchParams.set('preview', '1')
  location.replace(url.href)
}

import { mapCopy, translator } from './translations.js'
import { language } from './language.js'
import savedSite from '../content/site.json' with { type: 'json' }

// Only the dashboard opens the site in a preview frame.
const canPreview =
  !globalThis.window?.cnpPublished && (import.meta.env?.DEV || import.meta.env?.MODE === 'dashboard')
const preview =
  canPreview && window.parent !== window && window.name === 'cnp-preview'
    ? JSON.parse(sessionStorage.getItem('cnp-preview'))
    : globalThis.window?.cnpPublished

export const sourceSite = preview?.site ?? savedSite
export const tr = translator(sourceSite, language)
export const localized = (value) => (language === 'vi' ? value : mapCopy(value, (text) => tr(text), language))
export const site = localized(sourceSite)
export const previewProducts = preview?.products
export const previewEvents = preview?.events

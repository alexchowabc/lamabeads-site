import savedSite from '../content/site.json' with { type: 'json' }

// Only the dashboard opens the site in a preview frame.
const canPreview = import.meta.env?.DEV || import.meta.env?.MODE === 'dashboard'
const preview =
  canPreview && window.parent !== window && window.name === 'cnp-preview'
    ? JSON.parse(sessionStorage.getItem('cnp-preview'))
    : globalThis.window?.cnpPublished

export const site = preview?.site ?? savedSite
export const previewProducts = preview?.products
export const previewEvents = preview?.events

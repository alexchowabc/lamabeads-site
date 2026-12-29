import { tag } from './language.js'
import { site } from './content.js'

const cleanUrl = (value) => String(value || '').replace(/\/+$/, '')

export const brand = {
  name: import.meta.env.VITE_BRAND_NAME || site.name,
  siteUrl: cleanUrl(import.meta.env.VITE_SITE_URL || 'https://chaungocphuc.com'),
  locale: tag.replace('-', '_'),
  language: tag,
}

export const contact = {
  email: import.meta.env.VITE_CONTACT_EMAIL || site.email,
  phone: import.meta.env.VITE_CONTACT_PHONE || site.phone,
  zalo: import.meta.env.VITE_CONTACT_URL || site.zalo,
  hours: site.hours,
  regions: site.regions,
}

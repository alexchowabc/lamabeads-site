import { site } from './content.js'

const cleanUrl = (value) => String(value || '').replace(/\/+$/, '')

export const brand = {
  name: import.meta.env.VITE_BRAND_NAME || site.name,
  siteUrl: cleanUrl(import.meta.env.VITE_SITE_URL || 'https://chaungocphuc.com'),
  locale: 'vi_VN',
  language: 'vi-VN',
  productLine: 'trang sức ngọc',
  socialImageAlt: 'Trang sức ngọc chọn lọc',
}

export const contact = {
  email: import.meta.env.VITE_CONTACT_EMAIL || site.email,
  phone: import.meta.env.VITE_CONTACT_PHONE || site.phone,
  zalo: import.meta.env.VITE_CONTACT_URL || site.zalo,
  hours: site.hours,
  regions: site.regions,
}

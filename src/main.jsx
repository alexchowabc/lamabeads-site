import React from 'react'
import { createRoot } from 'react-dom/client'
import { endpoint, mediaUrl } from './data/website'
import './styles.css'

async function readLive() {
  const catalog = import.meta.env.MODE === 'dashboard' && document.getElementById('published-catalog')
  if (catalog) {
    window.cnpPublished = JSON.parse(catalog.textContent, (_, v) =>
      typeof v === 'string' && v.startsWith('/assets/') ? mediaUrl(v) : v,
    )
    return
  }
  if (
    import.meta.env.MODE === 'dashboard' ||
    !['chaungocphuc.com', 'www.chaungocphuc.com'].includes(location.hostname)
  )
    return
  const key = 'cnp-published-v2'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4500)
  try {
    const response = await fetch(endpoint + 'site?languages=1', {
      signal: controller.signal,
      credentials: 'omit',
    })
    const data = await response.json()
    if (!response.ok || !data.site?.menu || !data.products?.length || !Array.isArray(data.events))
      throw Error()
    window.cnpPublished = data
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    try {
      window.cnpPublished ??= JSON.parse(localStorage.getItem(key))
    } catch {}
  } finally {
    clearTimeout(timer)
  }
  if (window.cnpPublished) {
    const { site, events } = window.cnpPublished
    const toPublic = (_, v) => (typeof v === 'string' && v.startsWith('/assets/') ? mediaUrl(v) : v)
    Object.assign(window.cnpPublished, JSON.parse(JSON.stringify({ site, events }, toPublic)))
  }
}
const live = readLive()
live.then(async () => {
  const { default: App } = await import('./App.jsx')
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
})

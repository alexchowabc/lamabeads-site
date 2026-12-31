import React from 'react'
import { createRoot } from 'react-dom/client'
import { endpoint, mediaUrl } from './data/website'
import { language } from './data/language'
import './styles.css'

const root = createRoot(document.getElementById('root'))
const messages = {
  vi: ['Đang tải bộ sưu tập…', 'Chưa tải được bộ sưu tập. Vui lòng kiểm tra kết nối và thử lại.', 'Thử lại'],
  en: [
    'Loading the collection…',
    'The collection could not load. Check your connection and try again.',
    'Try again',
  ],
  'zh-CN': ['正在加载系列…', '暂时无法加载系列，请检查网络连接后重试。', '重试'],
  zh: ['正在載入系列…', '暫時無法載入系列，請檢查網路連線後再試。', '重試'],
}
const [loading, problem, retry] = messages[language]

// Design documents retain their local library references for validation.
// The studio resolves each approved asset at render time.
function toPublic(key, value) {
  if (key === 'source' && (this.type === 'image' || this.type === 'video')) return value
  return typeof value === 'string' && value.startsWith('/assets/') ? mediaUrl(value) : value
}

async function readLive() {
  if (import.meta.env.MODE === 'dashboard') {
    const catalog = document.getElementById('published-catalog')
    if (catalog) window.cnpPublished = JSON.parse(catalog.textContent, toPublic)
    return
  }
  if (import.meta.env.DEV) return

  // Never substitute an old release: a previously public piece may now be hidden.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(endpoint + 'site?languages=1', {
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
    })
    if (!response.ok) throw Error()
    const data = await response.json()
    if (
      !Array.isArray(data.site?.menu) ||
      !Array.isArray(data.products) ||
      !data.products.length ||
      !Array.isArray(data.events)
    )
      throw Error()
    const routes = new Set(document.querySelector('meta[name="cnp-routes"]')?.content.split(' '))
    data.dynamic = (data.dynamic || []).filter((path) => !routes.has(path))
    const { site, events } = data
    window.cnpPublished = {
      ...data,
      staticRoutes: routes,
      ...JSON.parse(JSON.stringify({ site, events }, toPublic)),
    }
  } finally {
    clearTimeout(timer)
  }
}

async function start() {
  const indicator = setTimeout(
    () =>
      root.render(
        <main className="catalogue-status" role="status">
          {loading}
        </main>,
      ),
    500,
  )
  try {
    await readLive()
    const { default: App } = await import('./App.jsx')
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    )
  } catch {
    root.render(
      <main className="catalogue-status">
        <p role="alert">{problem}</p>
        <button className="button primary" onClick={() => location.reload()}>
          {retry}
        </button>
      </main>,
    )
  } finally {
    clearTimeout(indicator)
  }
}
start()

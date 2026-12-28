import { site } from '../src/data/content.js'
import { slugifyVietnamese } from '../src/data/layout.js'
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { events } from '../src/data/events.js'
import { products } from '../src/data/products.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const dist = join(root, 'dist')
const indexFile = join(dist, 'index.html')

const pageRoutes = site.menu.filter((m) => /^\/page\/[a-z0-9-]+$/.test(m.path)).map((m) => m.path.slice(1))
const baseRoutes = ['collection', 'concierge', 'event', 'matching', 'care', 'about', 'contact']

const categoryRoutes = Array.from(new Set(products.map((product) => product.category))).map(
  (category) => `collection/${slugifyVietnamese(category)}`,
)

const productRoutes = products.map((product) => `product/${product.id}`)
const eventRoutes = events.map((event) => `event/${event.slug}`)
const routes = Array.from(
  new Set([...baseRoutes, ...pageRoutes, ...eventRoutes, ...categoryRoutes, ...productRoutes]),
)

copyFileSync(indexFile, join(dist, '404.html'))

for (const route of routes) {
  const target = join(dist, route, 'index.html')
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(indexFile, target)
}

console.log(`Built ${routes.length} static route pages for GitHub Pages.`)

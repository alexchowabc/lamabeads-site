import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { destinations, endpoint, mediaUrl } from '../src/data/website.js'

// Only published data is safe for static metadata. Fail the build rather than
// replacing the production sitemap with a local draft or an old inventory.
const response = await fetch(endpoint + 'site?languages=1', { signal: AbortSignal.timeout(30000) })
if (!response.ok) throw Error('Cannot load published site: ' + response.status)
const data = await response.json()
const { site, products, events } = data
if (!site?.menu?.length || !products?.length || !Array.isArray(events))
  throw Error('Invalid public catalogue')
const routes = destinations(data)
const dist = join(import.meta.dirname, '..', 'dist')
const root = 'https://chaungocphuc.com'
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const paths = routes.map((r) => r.path)
if (!paths.includes('/') || paths.some((path) => !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(path)))
  throw Error('Invalid public route')
const shell = readFileSync(join(dist, 'index.html'), 'utf8').replace(
  '</head>',
  () => '<meta name="cnp-routes" content="' + paths.join(' ') + '">\n</head>',
)
const url = (path) => root + (path === '/' ? '/' : path + '/')
function write(path, html) {
  const dir = join(dist, path)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
}
writeFileSync(join(dist, '404.html'), shell)
write('/matching', shell)
for (const { path, item, label, visible } of routes) {
  const text = (value) => escape(value.replaceAll('{name}', () => site.name))
  const title = text(item.seoTitle || item.name || item.detailTitle || item.title || label)
  const heading = title === escape(site.name) ? title : title + ' | ' + escape(site.name)
  const description = text(
    item.seoDescription ||
      item.shortDescription ||
      item.intro ||
      item.description ||
      item.text ||
      item.subtitle ||
      item.detailLead ||
      item.title ||
      label,
  )
  const image =
    item.shareImage ||
    (item.previewImage && '/assets/product-gallery/images/cnp-products/' + item.previewImage) ||
    item.photos?.find((p) => p.id === item.coverPhotoId)?.src ||
    site.shareImage ||
    site.poster ||
    site.logo
  const metadata = [
    '<title>' + heading + '</title>',
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + url(path) + '">',
    '<meta property="og:url" content="' + url(path) + '">',
    '<meta property="og:title" content="' + heading + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:type" content="' + (path.startsWith('/product/') ? 'product' : 'website') + '">',
    '<meta property="og:image" content="' + escape(new URL(mediaUrl(image), root).href) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    visible === false ? '<meta name="robots" content="noindex">' : '',
  ].join('\n    ')
  write(
    path,
    shell.replace(/<meta\s+name="description"[^>]*>/, '').replace(/<title>.*?<\/title>/, () => metadata),
  )
}
const entries = routes
  .filter((r) => r.visible !== false)
  .map((r) => '  <url><loc>' + url(r.path) + '</loc></url>')
writeFileSync(
  join(dist, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n'),
)
writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + root + '/sitemap.xml\n')
console.log('Built', routes.length, 'public routes and', entries.length, 'sitemap entries.')

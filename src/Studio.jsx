import { Fragment } from 'react'
import { lookOf } from './appearance'
import { studioCSS } from './studio'
import { sourceSite, site, tr } from './data/content'
import { language, localizedPath } from './data/language'
import { products } from './data/products'
import { events } from './data/events'
import { categoriesFor, slugifyVietnamese } from './data/layout'
import { publicPath, mediaUrl } from './data/website'
import './studio.css'

const design = lookOf(sourceSite).studio
const css = studioCSS(design)
const find = (id) => products.find((p) => p.id === id)
const href = (path) => localizedPath(publicPath(path))
const categories = categoriesFor(sourceSite, products).filter((c) =>
  products.some((p) => p.category === c.name),
)
const hero = find(site.hero) || products[0]
export function StudioStyles() {
  return css ? <style>{css}</style> : null
}

// Native components remain mounted as real React content, including their
// callbacks, focus management, translations, links and media players.
export function StudioRegion({ route, entries, product, children }) {
  const blocks = design?.pages[route]
  const parts = entries ?? [['original', children]]
  if (!blocks) return entries ? parts.map(([, element]) => element) : children
  const reserved = new Set()
  function reserve(items) {
    for (const node of items) {
      if (node.type === 'slot') reserved.add(node.part)
      if (node.children) reserve(node.children)
    }
  }
  reserve(blocks)
  const page = site[route] || site.home
  const copy = (value) =>
    typeof value === 'object'
      ? value[language]
      : {
          '@brand': site.name,
          '@title': page.title,
          '@intro': page.intro,
          '@cta': page.cta,
          '@featured': site.home.featured,
          '@product.name': product?.name,
          '@product.description': product?.fullDescription,
          '@product.category': product && tr(product.category),
          '@product.code': product?.id.toUpperCase(),
        }[value]
  function link(to) {
    const item = to === 'current' ? product : find(to)
    if (item) return '/product/' + item.id
    if (to.startsWith('category/') && categories.some((c) => 'category/' + slugifyVietnamese(c.name) === to))
      return '/collection/' + to.slice(9)
    if (to.startsWith('event/') && events.some((e) => 'event/' + e.slug === to)) return '/' + to
    return site.menu.find((m) => m.visible && m.route === to)?.path
  }
  function render(node, key) {
    const { type, source, index } = node
    const cls = 'ds-' + type + ' ' + key
    switch (type) {
      case 'slot':
        return parts
          .filter(([id]) => (node.part === '*' ? !reserved.has(id) : node.part === id))
          .map(([id, el]) => <Fragment key={id}>{el}</Fragment>)
      case 'group':
        return <div className={cls}>{draw(node.children, key)}</div>
      case 'heading': {
        const Heading = 'h' + (node.level || 2)
        return <Heading className={cls}>{copy(node.text)}</Heading>
      }
      case 'text':
        return <p className={cls}>{copy(node.text)}</p>
      case 'line':
        return <hr className={cls} />
      case 'button': {
        const target = link(node.to)
        return target ? (
          <a className={cls} href={href(target)}>
            {copy(node.text)}
          </a>
        ) : null
      }
      case 'menu':
      case 'categories': {
        const items =
          type === 'menu'
            ? site.menu.filter((m) => m.visible)
            : categories.map((c) => ({ path: '/collection/' + slugifyVietnamese(c.name), label: tr(c.name) }))
        return (
          <nav className={cls}>
            {items.map((m) => (
              <a key={m.path} href={href(m.path)}>
                {m.label}
              </a>
            ))}
          </nav>
        )
      }
      case 'image':
      case 'video': {
        const item = source === 'current' ? product : source === 'hero' ? hero : find(source)
        const asset = source.startsWith('/') ? (window.cnpPublished ? mediaUrl(source) : source) : null
        const image =
          asset && type === 'image'
            ? asset
            : source === 'logo'
              ? site.logo || '/assets/brand/cnp-logo-lockup-v2.png'
              : source === 'poster'
                ? site.poster
                : item?.galleryImages[index] || item?.previewImage
        const clip = asset
          ? { src: asset }
          : source === 'poster'
            ? { src: site.video, poster: site.poster }
            : item?.videos[index ?? 0]
        const label = copy(node.alt) ?? item?.name ?? site.name
        if (type === 'video' && clip?.src)
          return (
            <video
              className={cls}
              controls
              playsInline
              preload="none"
              aria-label={label}
              src={clip.src}
              poster={clip.poster || image}
            />
          )
        return image ? <img className={cls} src={image} alt={label} /> : null
      }
      case 'products': {
        const list = node.ids ? node.ids.map(find).filter(Boolean) : products.filter((p) => p !== product)
        return (
          <div className={cls}>
            {list.slice(0, node.limit ?? (node.ids ? 48 : 6)).map((p) => (
              <a key={p.id} href={href('/product/' + p.id)}>
                <img src={p.previewImage} alt="" loading="lazy" />
                <span>{p.name}</span>
              </a>
            ))}
          </div>
        )
      }
    }
  }
  function draw(items, prefix) {
    return items.map((node, i) => <Fragment key={i}>{render(node, prefix + '-' + i)}</Fragment>)
  }
  return draw(blocks, 'ds-' + route)
}

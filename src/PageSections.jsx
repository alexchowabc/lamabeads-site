import { StudioRegion } from './Studio.jsx'
import { localizedPath } from './data/language'
import { publicPath, resolveDestination } from './data/website'
import { products } from './data/products'
import { events } from './data/events'
import { Fragment } from 'react'
import { site, sourceSite, tr } from './data/content'
import { sectionsFor } from './data/layout'

function Content({ item, nested = false }) {
  const Heading = nested ? 'h3' : 'h2'
  const target = resolveDestination({ site: sourceSite, products, events }, item)
  return (
    <div className={'page-content' + (item.image ? ' with-photo' : '')}>
      {item.image && <img src={item.image} alt={item.alt || ''} loading="lazy" />}
      <div>
        {item.label && <p className="section-kicker">{item.label}</p>}
        {item.title && <Heading>{item.title}</Heading>}
        {item.text && <p className="page-text">{item.text.replaceAll('{name}', () => site.name)}</p>}
        {target && (
          <a className="button secondary" href={localizedPath(publicPath(target.path))}>
            {item.cta || tr(target.label)}
          </a>
        )}
      </div>
    </div>
  )
}

export function PageSections({ route, slots, product }) {
  function render(item) {
    if (item.hidden) return null
    const children = (item.children ?? []).filter((c) => !c.hidden)
    return (
      <Fragment key={item.id}>
        {item.heading && (
          <div className="section page-block">
            <h2>{item.heading}</h2>
          </div>
        )}
        {item.kind === 'custom' ? (
          <section className="section page-block">
            <Content item={item} />
          </section>
        ) : (
          slots[item.kind]
        )}
        {children.length > 0 && (
          <div className="section page-children">
            {children.map((c) => (
              <Content item={c} nested key={c.id} />
            ))}
          </div>
        )}
      </Fragment>
    )
  }
  const entries = sectionsFor(site, route).map((item) => [item.id, render(item)])
  return <StudioRegion route={route} entries={entries} product={product} />
}
export function CustomPage({ route }) {
  const page = site[route]
  return (
    <section className="luxury-page section">
      <PageSections
        route={route}
        slots={{
          intro: (
            <div className="luxury-page-hero">
              <div>
                {!page.hideTitle && <h1>{page.title}</h1>}
                <p>{page.intro}</p>
              </div>
            </div>
          ),
        }}
      />
    </section>
  )
}

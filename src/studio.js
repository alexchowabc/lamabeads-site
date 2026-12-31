// Shared by the storefront, design editor and publishing worker. Designs are
// data. Generate CSS only from bounded declarations and local selectors.
export const properties = (
  'display flex flex-direction flex-wrap flex-flow flex-basis flex-grow flex-shrink order align-content align-items align-self justify-content justify-items justify-self place-content place-items gap row-gap column-gap grid-template-columns grid-template-rows grid-auto-rows grid-auto-flow grid-column grid-row ' +
  'background background-color background-size background-position color opacity box-shadow text-shadow border border-color border-width border-style border-top border-right border-bottom border-left border-radius outline outline-offset ' +
  'padding padding-inline padding-block padding-top padding-right padding-bottom padding-left margin margin-block margin-inline margin-top margin-right margin-bottom margin-left width max-width min-width height max-height min-height aspect-ratio object-fit object-position overflow overflow-x overflow-y box-sizing ' +
  'font-family font-size font-weight font-style font-variant line-height letter-spacing word-spacing text-transform text-align text-decoration text-wrap white-space overflow-wrap vertical-align ' +
  'position inset top bottom left right z-index isolation transform transform-origin transition filter backdrop-filter mix-blend-mode clip-path columns column-count'
).split(' ')
const props = new Set(properties)
const funcs = new Set(
  'rgb rgba hsl hsla linear-gradient radial-gradient conic-gradient repeating-linear-gradient repeating-radial-gradient clamp min max minmax repeat calc var translate translateX translateY translate3d scale scaleX scaleY rotate skew blur brightness contrast saturate grayscale drop-shadow circle ellipse polygon inset cubic-bezier'.split(
    ' ',
  ),
)
const modes = ['style', 'tablet', 'phone', 'hover']
const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
const only = (x, keys) => object(x) && Object.keys(x).every((k) => keys.includes(k))
const match = (x, re) => typeof x === 'string' && re.test(x)
const product = /^cnp-\d{3}$/
export function librarySource(value, type) {
  return (
    match(value, /^\/assets\/[a-zA-Z0-9/_ .-]{1,220}\.(webp|jpg|jpeg|png|avif|mp4)$/) &&
    !value.includes('..') &&
    (type === 'video') === value.endsWith('.mp4')
  )
}
export function studioAssets(design) {
  const assets = []
  function read(items) {
    for (const item of items) {
      if (item.source?.startsWith('/')) assets.push(item.source)
      if (item.children) read(item.children)
    }
  }
  if (design) Object.values(design.pages).forEach(read)
  return [...new Set(assets)]
}
const page = /^(?:home|collection|contact|concierge|care|about|event|page-[a-z0-9-]{1,64})$/
const region = (x) => match(x, page) || ['header', 'footer', 'product', 'eventDetail'].includes(x)
const destination = (s) =>
  match(s, page) || match(s, product) || s === 'current' || match(s, /^(event|category)\/[a-z0-9-]{1,100}$/)
const words = (value) =>
  match(
    value,
    /^@(brand|title|intro|cta|featured|product\.name|product\.description|product\.category|product\.code)$/,
  ) ||
  (only(value, ['vi', 'en', 'zh', 'zh-CN']) &&
    ['vi', 'en', 'zh', 'zh-CN'].every(
      (k) =>
        typeof value[k] === 'string' && value[k].trim() && value[k].length <= 2500 && !/[<>]/.test(value[k]),
    ))
function safeValue(v) {
  if (!match(v, /^[a-zA-Z0-9.,%#() /+*-]{1,240}$/) || /\/\*|\*\/|url|image|expression|javascript/i.test(v))
    return false
  let depth = 0
  for (const token of v.match(/[A-Za-z0-9_-]*\(|\)/g) || []) {
    if (token === ')') {
      if (--depth < 0) return false
    } else if (!funcs.has(token.slice(0, -1)) || ++depth > 6) return false
  }
  return depth === 0
}
function styles(x, path) {
  for (const key of modes) {
    if (!(key in x)) continue
    const group = x[key]
    if (!object(group)) return path + '.' + key
    for (const [prop, val] of Object.entries(group)) {
      if (!props.has(prop) || !safeValue(val)) return path + '.' + key + '.' + prop
    }
  }
}
const attributes = {
  slot: ['part'],
  group: ['children'],
  heading: ['text', 'level'],
  text: ['text'],
  button: ['text', 'to'],
  image: ['source', 'index', 'alt'],
  video: ['source', 'index'],
  products: ['ids', 'limit'],
  menu: [],
  categories: [],
  line: [],
}
export const requiredParts = {
  header: ['original'],
  collection: ['filters', 'catalog'],
  product: ['details'],
  event: ['list'],
  eventDetail: ['original'],
}
export function studioError(doc) {
  if (
    !only(doc, ['pages', 'rules']) ||
    !object(doc.pages) ||
    !Array.isArray(doc.rules) ||
    doc.rules.length > 240
  )
    return 'pages / rules'
  try {
    if (new TextEncoder().encode(JSON.stringify(doc)).length > 96000) return '96 KB'
  } catch {
    return 'JSON'
  }
  for (const [index, rule] of doc.rules.entries()) {
    const path = 'rules[' + index + ']'
    if (!only(rule, ['target', 'page', ...modes]) || (rule.page !== undefined && !region(rule.page)))
      return path
    if (
      !match(rule.target, /^[a-zA-Z0-9. >_-]{1,130}$/) ||
      !rule.target
        .split(/ *> *| +/)
        .every((s) => /^(?:[a-z][a-z0-9-]*|\.[a-zA-Z][\w-]*)(?:\.[a-zA-Z][\w-]*)*$/.test(s))
    )
      return path + '.target'
    const err = styles(rule, path)
    if (err) return err
  }
  let count = 0
  for (const [name, blocks] of Object.entries(doc.pages)) {
    const root = 'pages.' + name
    if (!region(name)) return root
    const seen = new Set()
    function visit(list, prefix, depth) {
      if (!Array.isArray(list) || !list.length || depth > 8) return prefix
      for (const [i, node] of list.entries()) {
        const path = prefix + '[' + i + ']'
        if (++count > 360) return '360 blocks'
        if (!object(node) || typeof node.type !== 'string' || !Object.hasOwn(attributes, node.type))
          return path + '.type'
        const { type, part, source, index, ids, limit } = node
        if (!only(node, ['type', ...attributes[type], ...(type === 'slot' ? [] : modes)])) return path
        const err = styles(node, path)
        if (err) return err
        if (type === 'slot') {
          if (!match(part, /^(?:\*|[a-zA-Z0-9_-]{1,100})$/) || seen.has(part)) return path + '.part'
          seen.add(part)
        }
        if (type === 'group') {
          const bad = visit(node.children, path + '.children', depth + 1)
          if (bad) return bad
        }
        if (['text', 'heading', 'button'].includes(type) && !words(node.text)) return path + '.text'
        if (type === 'heading' && node.level !== undefined && ![1, 2, 3, 4].includes(node.level))
          return path + '.level'
        if (type === 'button' && !destination(node.to)) return path + '.to'
        if (type === 'image' || type === 'video') {
          if (
            !['hero', 'current', 'poster'].includes(source) &&
            !(type === 'image' && source === 'logo') &&
            !match(source, product) &&
            !librarySource(source, type)
          )
            return path + '.source'
          if (index !== undefined && (!Number.isInteger(index) || index < 0 || index > 100))
            return path + '.index'
          if (node.alt !== undefined && !words(node.alt)) return path + '.alt'
        }
        if (type === 'products') {
          if (
            ids !== undefined &&
            (!Array.isArray(ids) ||
              ids.length > 48 ||
              !ids.every((id) => match(id, product)) ||
              new Set(ids).size !== ids.length)
          )
            return path + '.ids'
          if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 48))
            return path + '.limit'
        }
      }
    }
    const bad = visit(blocks, root, 1)
    if (bad) return bad
    for (const part of requiredParts[name] || [])
      if (!seen.has('*') && !seen.has(part)) return root + ' → ' + part
  }
  return ''
}
export function studioCSS(doc) {
  if (!doc || studioError(doc)) return ''
  const output = { style: '', tablet: '', phone: '', hover: '' }
  function emit(target, node) {
    for (const mode of modes) {
      if (!node[mode]) continue
      const declarations = Object.entries(node[mode])
        .map(([k, v]) => k + ':' + v + '!important')
        .join(';')
      output[mode] += target + (mode === 'hover' ? ':hover' : '') + '{' + declarations + '}\n'
    }
  }
  const root = '#root .app-shell'
  for (const rule of doc.rules)
    emit(root + (rule.page ? '[data-page="' + rule.page + '"]' : '') + ' ' + rule.target, rule)
  function visit(list, prefix) {
    list.forEach((item, i) => {
      const name = prefix + '-' + i
      emit(root + ' .' + name, item)
      if (item.children) visit(item.children, name)
    })
  }
  for (const [key, list] of Object.entries(doc.pages)) visit(list, 'ds-' + key)
  return (
    output.style +
    '@media(max-width:1024px){' +
    output.tablet +
    '}@media(max-width:700px){' +
    output.phone +
    '}@media(hover:hover){' +
    output.hover +
    '}'
  )
}

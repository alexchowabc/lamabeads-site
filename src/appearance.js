import { studioError } from './studio.js'
// Only data from this small allowlist can become a CSS value. Missing settings
// mean the original design, including for releases from before the editor.
export const palettes = {
  lavender: { accent: '#6f5796', paper: '#ffffff', ink: '#141019' },
  jade: { accent: '#12684f', paper: '#ffffff', ink: '#102e26' },
}
export const options = {
  type: ['classic', 'modern', 'serif'],
  scale: ['normal', 'large', 'larger'],
  homeLayout: ['cover', 'center', 'split'],
  productLayout: ['gallery', 'details', 'stack'],
  grid: ['standard', 'large'],
  shape: ['pill', 'soft', 'square'],
  spacing: ['normal', 'compact', 'airy'],
  motion: ['normal', 'calm'],
}
const defaults = Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v[0]]))
export const originalLook = { ...palettes.lavender, ...defaults }
export function validLook(value) {
  return (
    value === undefined ||
    (value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every((k) => k === 'studio' || Object.hasOwn(originalLook, k)) &&
      (!Object.hasOwn(value, 'studio') || !studioError(value.studio)) &&
      Object.keys(palettes.lavender).every(
        (k) => typeof value[k] === 'string' && /^#[a-f\d]{6}$/i.test(value[k]),
      ) &&
      Object.entries(options).every(([k, choices]) => choices.includes(value[k])))
  )
}
export const lookOf = (site) => (validLook(site.appearance) && site.appearance) || originalLook
export const sameLook = (a, b) =>
  Object.keys(originalLook).every((k) => a[k] === b[k]) &&
  JSON.stringify(a.studio) === JSON.stringify(b.studio)
export function withLook(site, look) {
  const next = { ...site }
  if (sameLook(look, originalLook)) delete next.appearance
  else next.appearance = look
  return next
}

const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16))
const blend = (a, b, p) => a.map((v, i) => Math.round(v + (b[i] - v) * p))
function light(c) {
  const [r, g, b] = c.map((v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}
const white = [255, 255, 255]
const black = [0, 0, 0]
const css = (c) => 'rgb(' + c.join(',') + ')'
export function colors(look) {
  const accent = rgb(look.accent)
  const paper = rgb(look.paper)
  const canvas = light(paper) < 0.8 ? blend(paper, white, 0.92) : paper
  function readable(c) {
    for (let i = 0; i < 12 && (light(canvas) + 0.05) / (light(c) + 0.05) < 5.5; i++) c = blend(c, black, 0.15)
    return c
  }
  const ink = readable(rgb(look.ink))
  const deep = readable(accent)
  const tint = (amount) => css(blend(canvas, deep, amount))
  return {
    canvas: css(canvas),
    ink: css(ink),
    body: css(blend(ink, deep, 0.24)),
    muted: css(readable(blend(ink, canvas, 0.44))),
    'lavender-deep': css(deep),
    'lavender-ink': css(blend(ink, deep, 0.52)),
    lavender: tint(0.16),
    'lavender-soft': tint(0.055),
    'lavender-mist': tint(0.012),
    surface: tint(0.025),
    'surface-strong': tint(0.09),
    stone: tint(0.03),
    line: tint(0.12),
    'line-strong': tint(0.26),
    'action-fill': css(accent),
    'action-text': light(accent) > 0.179 ? '#000000' : '#ffffff',
    'accent-rgb': deep.join(','),
    'shadow-rgb': ink.join(','),
  }
}

export function applyLook(root, look) {
  const custom = !Object.keys(palettes.lavender).every((k) => look[k] === palettes.lavender[k])
  root.toggleAttribute('data-palette', custom)
  for (const [name, color] of Object.entries(colors(look))) {
    if (custom) root.style.setProperty('--' + name, color)
    else root.style.removeProperty('--' + name)
  }
  for (const [name, value] of Object.entries(defaults)) {
    if (look[name] === value) delete root.dataset[name]
    else root.dataset[name] = look[name]
  }
}

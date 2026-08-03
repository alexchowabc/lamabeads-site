import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { basename, join } from 'node:path'

import productContent from '../src/content/products.json' with { type: 'json' }

const root = join(import.meta.dirname, '..')
const imageRoot = join(root, 'public/assets/product-gallery/images/cnp-products')
const videoRoot = join(root, 'public/assets/product-gallery/videos/cnp-products')

const requiredTextFields = [
  'id',
  'name',
  'category',
  'shortDescription',
  'fullDescription',
  'materials',
  'meaning',
  'care',
  'inspection',
]

const allowedPlacements = new Set(['face', 'hand', 'neck', 'wrist', 'other'])

const assertString = (value, label) => {
  assert.equal(typeof value, 'string', `${label} must be text`)
  assert.ok(value.trim(), `${label} cannot be empty`)
}

assert.ok(Array.isArray(productContent), 'src/content/products.json must be an array')
assert.ok(productContent.length > 0, 'src/content/products.json must include at least one product')

const productIds = new Set()

for (const [index, product] of productContent.entries()) {
  const label = product?.id || `product at index ${index}`
  assert.equal(typeof product, 'object', `${label} must be an object`)

  for (const field of requiredTextFields) {
    assertString(product[field], `${label}.${field}`)
  }

  assert.match(product.id, /^cnp-\d{3}$/, `${label}.id must look like cnp-001`)
  assert.ok(!productIds.has(product.id), `${product.id} is duplicated`)
  productIds.add(product.id)

  assert.ok(Array.isArray(product.galleryImages), `${label}.galleryImages must be an array`)
  assert.ok(product.galleryImages.length > 0, `${label}.galleryImages needs at least one image`)
  for (const image of product.galleryImages) {
    assertString(image, `${label}.galleryImages item`)
    assert.equal(image, basename(image), `${label}.galleryImages should use file names only`)
    assert.ok(existsSync(join(imageRoot, image)), `${label} image file is missing: ${image}`)
  }

  if (product.previewImage) {
    assert.equal(product.previewImage, basename(product.previewImage), `${label}.previewImage should use a file name only`)
    assert.ok(existsSync(join(imageRoot, product.previewImage)), `${label} preview image is missing: ${product.previewImage}`)
  }

  assert.ok(Array.isArray(product.videos), `${label}.videos must be an array`)
  for (const [videoIndex, video] of product.videos.entries()) {
    const videoLabel = `${label}.videos[${videoIndex}]`
    assertString(video.file, `${videoLabel}.file`)
    assert.equal(video.file, basename(video.file), `${videoLabel}.file should use a file name only`)
    assert.ok(existsSync(join(videoRoot, video.file)), `${videoLabel} video file is missing: ${video.file}`)
    if (video.poster) {
      assert.equal(video.poster, basename(video.poster), `${videoLabel}.poster should use a file name only`)
      assert.ok(existsSync(join(imageRoot, video.poster)), `${videoLabel} poster image is missing: ${video.poster}`)
    }
  }

  assert.ok(Array.isArray(product.highlights), `${label}.highlights must be an array`)
  assert.ok(product.highlights.length > 0, `${label}.highlights needs at least one line`)
  product.highlights.forEach((highlight, highlightIndex) => assertString(highlight, `${label}.highlights[${highlightIndex}]`))

  assert.ok(Array.isArray(product.relatedIds), `${label}.relatedIds must be an array`)

  assert.equal(typeof product.profile, 'object', `${label}.profile must be an object`)
  assertString(product.profile.color, `${label}.profile.color`)
  assertString(product.profile.metal, `${label}.profile.metal`)
  assertString(product.profile.placement, `${label}.profile.placement`)
  assertString(product.profile.weight, `${label}.profile.weight`)
  assert.ok(allowedPlacements.has(product.profile.placement), `${label}.profile.placement has an unsupported value`)
  assert.ok(Array.isArray(product.profile.mood), `${label}.profile.mood must be an array`)
  assert.ok(Array.isArray(product.profile.occasion), `${label}.profile.occasion must be an array`)
}

for (const product of productContent) {
  for (const relatedId of product.relatedIds) {
    assert.ok(productIds.has(relatedId), `${product.id}.relatedIds contains unknown product id: ${relatedId}`)
    assert.notEqual(product.id, relatedId, `${product.id}.relatedIds cannot include itself`)
  }
}

console.log(`Validated ${productContent.length} editable products.`)

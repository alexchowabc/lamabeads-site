import { mediaUrl } from './website.js'
import { previewProducts, localized } from './content.js'
import productContent from '../content/products.json' with { type: 'json' }

const asset = (path) => (globalThis.window?.cnpPublished ? mediaUrl(path) : path)
const imageAsset = (name) => asset(`/assets/product-gallery/images/cnp-products/${name}`)
const videoAsset = (name) => asset(`/assets/product-gallery/videos/cnp-products/${name}`)

const defaultVideo = localized({
  label: 'Góc ánh sáng',
  duration: 'Tự phát nhẹ',
  description: 'Xem sắc ngọc và độ bóng dưới ánh sáng mềm.',
})

const defaultProfile = {
  color: 'ngọc',
  metal: 'không rõ',
  mood: [],
  occasion: [],
  placement: 'other',
  weight: 'vừa',
}

const normalizeVideo = (video, product) => ({
  src: videoAsset(video.file),
  poster: imageAsset(video.poster || product.previewImage || product.galleryImages?.[0]),
  label: video.label || defaultVideo.label,
  duration: video.duration || defaultVideo.duration,
  description: video.description || defaultVideo.description,
})

const normalizeProfile = (profile = {}) => ({
  ...defaultProfile,
  ...profile,
  mood: Array.isArray(profile.mood) ? profile.mood : [],
  occasion: Array.isArray(profile.occasion) ? profile.occasion : [],
})

const normalizeProduct = (product) => {
  const galleryImages = product.galleryImages?.length
    ? product.galleryImages
    : [product.previewImage].filter(Boolean)
  const previewImage = product.previewImage || galleryImages[0]

  const { category, subcategory, origin, profile, ...copy } = product
  const translated = localized(copy)
  return {
    ...translated,
    category,
    subcategory,
    origin,
    previewImage: imageAsset(previewImage),
    galleryImages: galleryImages.map(imageAsset),
    videos: (translated.videos || []).map((video) =>
      normalizeVideo(video, { ...product, previewImage, galleryImages }),
    ),
    highlights: translated.highlights || [],
    relatedIds: product.relatedIds || [],
    profile: normalizeProfile(profile),
  }
}

export const rawProducts = (previewProducts ?? (import.meta.env?.PROD ? [] : productContent)).filter(
  (item) => !item.archived,
)
export const products = rawProducts.map(normalizeProduct)

export const productProfiles = Object.fromEntries(products.map((product) => [product.id, product.profile]))

export const featuredProduct = products[0]

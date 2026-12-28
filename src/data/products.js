import { mediaUrl } from './website.js'
import { previewProducts } from './content.js'
import productContent from '../content/products.json' with { type: 'json' }

const asset = (path) => (globalThis.window?.cnpPublished ? mediaUrl(path) : path)
const imageAsset = (name) => asset(`/assets/product-gallery/images/cnp-products/${name}`)
const videoAsset = (name) => asset(`/assets/product-gallery/videos/cnp-products/${name}`)

const defaultVideo = {
  label: 'Góc ánh sáng',
  duration: 'Tự phát nhẹ',
  description: 'Xem sắc ngọc và độ bóng dưới ánh sáng mềm.',
}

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

  return {
    ...product,
    previewImage: imageAsset(previewImage),
    galleryImages: galleryImages.map(imageAsset),
    videos: (product.videos || []).map((video) =>
      normalizeVideo(video, { ...product, previewImage, galleryImages }),
    ),
    highlights: product.highlights || [],
    relatedIds: product.relatedIds || [],
    profile: normalizeProfile(product.profile),
  }
}

export const products = (previewProducts ?? productContent)
  .filter((item) => !item.archived)
  .map(normalizeProduct)

export const productProfiles = Object.fromEntries(products.map((product) => [product.id, product.profile]))

export const featuredProduct = products[0]

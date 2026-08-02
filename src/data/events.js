import hanoiJan2026Event from './events/hanoiJan2026.js'

export const events = [
  hanoiJan2026Event,
]

export const featuredEvent = events[0]

export const getEventPath = (event) => (event?.slug ? `/event/${event.slug}` : '/event')

export const getEventBySlug = (slug) => events.find((event) => event.slug === slug)

export const getEventPhotoCount = () => events.reduce((total, event) => total + (event.totalPhotos || 0), 0)

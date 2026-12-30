import { language } from './language.js'
import { defaultPhoto, localOverrides } from './translations.js'
import hanoi from './events/hanoiJan2026.js'
import { sourceSite as site, previewEvents, localized, tr } from './content.js'

export function editableEvent({ coverPhoto, previewPhotos, totalPhotos, ...event }) {
  return event
}

export const events = (previewEvents ?? site.events ?? [hanoi])
  .filter((event) => !event.archived)
  .map((raw) => {
    const event = localized(raw)
    if (language !== 'vi')
      event.photos.forEach((photo, i) => {
        if (defaultPhoto(raw.photos[i].alt) && !localOverrides(raw.photos[i], language).alt)
          photo.alt = tr('{0} · Ảnh {1}', [event.title, photo.groupLabel].filter(Boolean).join(' · '), i + 1)
      })
    const photo = (id) => event.photos.find((item) => item.id === id)
    return {
      ...event,
      totalPhotos: event.photos.length,
      coverPhoto: photo(event.coverPhotoId) || event.photos[0],
      previewPhotos: event.featuredPhotoIds.map(photo).filter(Boolean),
    }
  })

export const featuredEvent = events[0]

export const getEventPath = (event) => (event?.slug ? `/event/${event.slug}` : '/event')
export const getEventBySlug = (slug) =>
  events.find((event) => event.slug === slug) ?? events.find((e) => e.aliases?.includes(slug))
export const getEventPhotoCount = () => events.reduce((total, event) => total + event.totalPhotos, 0)

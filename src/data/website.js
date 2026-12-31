import { categoriesFor, slugifyVietnamese } from './layout.js'

export const endpoint = 'https://dashboard.chaungocphuc.com/published/'
export const filterLabels = {
  search: 'Tìm thiết kế',
  category: 'Dòng sản phẩm',
  child: 'Danh mục con',
  color: 'Sắc ngọc',
  metal: 'Chi tiết',
  mood: 'Cảm giác',
  origin: 'Bộ sưu tập',
  sort: 'Sắp xếp',
}
export const mobileDefaults = ['search', 'category', 'child', 'origin']
export const detailLabels = {
  code: 'Mã thiết kế',
  materials: 'Chất liệu',
  views: 'Góc nhìn',
  service: 'Dịch vụ',
  price: 'Báo giá',
  size: 'Dáng & kích thước',
  meaning: 'Ý nghĩa',
  inspection: 'Điểm nên quan sát',
  care: 'Bảo quản',
  observe: 'Quan sát',
  fit: 'Kích thước & dáng đeo',
  pack: 'Đóng gói',
}
export const questions = [
  { label: 'Dáng trang sức', options: [] },
  { label: 'Phong cách', options: ['Thanh lịch', 'Dịu nhẹ', 'Nổi bật', 'Dễ đeo mỗi ngày'] },
  { label: 'Cần xem thêm', options: ['Ảnh cận', 'Video ánh sáng', 'Gợi ý phối', 'Kích thước'] },
]
export const emailDefaults = {
  subject: 'Tư vấn {name}',
  greeting: 'Chào {name}, tôi muốn được tư vấn một thiết kế trang sức ngọc phù hợp.',
  request: 'Vui lòng gửi thêm ảnh và video cận, tình trạng thiết kế và gợi ý phối cùng phù hợp.',
}
export const categoryBySlug = (catalog, slug) =>
  catalog.find((c) => slugifyVietnamese(c.name) === slug) ?? catalog.find((c) => c.aliases?.includes(slug))
export function destinations({ site, products, events }) {
  return [
    ...site.menu.map((m) => ({ ...m, item: site[m.route] })),
    ...products
      .filter((p) => !p.archived)
      .map((p) => ({ item: p, route: '/product/' + p.id, path: '/product/' + p.id, label: p.name })),
    ...events
      .filter((e) => !e.archived)
      .map((e) => ({ item: e, route: '/event/' + e.slug, path: '/event/' + e.slug, label: e.title })),
    ...categoriesFor(site, products).map((c) => ({
      item: c,
      route: '/collection/' + slugifyVietnamese(c.name),
      path: '/collection/' + slugifyVietnamese(c.name),
      label: c.name,
    })),
  ]
}
export function resolveDestination(data, item) {
  if (!item.link) return null
  if (item.link === 'external')
    return /^https:\/\//i.test(item.url) && URL.canParse(item.url)
      ? { path: item.url, label: new URL(item.url).hostname }
      : null
  const routes = destinations(data)
  return (
    routes.find((r) => r.route === item.link) ??
    routes.find((r) =>
      r.item?.aliases?.some((slug) => r.path.substring(0, r.path.lastIndexOf('/') + 1) + slug === item.link),
    )
  )
}
export function mediaUrl(path) {
  return /\/cnp-upload-[0-9a-f]{24}\.(jpg|webp|mp4)$/.test(path)
    ? endpoint + 'media/' + path.split('/').at(-1)
    : path
}

// New paths do not have a static GitHub Pages entry until the next storefront build.
export function publicPath(path) {
  const live = globalThis.window?.cnpPublished
  if (live?.dynamic?.includes(path)) return '/?view=' + encodeURIComponent(path)
  return live?.staticRoutes?.has(path) && path !== '/' ? path + '/' : path
}

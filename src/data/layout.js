// Defaults are read lazily so existing drafts and backups keep their original data.
const COMPLEMENT_CATEGORY_ORDER = ['Hoa tai', 'Vòng cổ', 'Vòng tay', 'Nhẫn', 'Vòng kiềng']
const MATCH_SLOT_LABELS = {
  'Hoa tai': 'Gần gương mặt',
  'Vòng cổ': 'Đường cổ',
  'Vòng tay': 'Cổ tay mềm',
  Nhẫn: 'Điểm nhấn bàn tay',
  'Vòng kiềng': 'Cổ tay rõ nét',
}
const CATEGORY_GUIDES = {
  'Hoa tai': {
    title: 'Tôn sáng gương mặt.',
    text: 'Chọn dáng theo độ rơi, sắc ngọc và cảm giác khi đeo.',
    points: ['Độ cân hai bên', 'Móc/chốt', 'Sắc ngọc lên da'],
  },
  'Vòng cổ': {
    title: 'Một điểm nhìn ở đường cổ.',
    text: 'Ưu tiên độ rơi, tỷ lệ mặt treo và sự hài hòa với cổ áo.',
    points: ['Chiều dài chuỗi', 'Tỷ lệ mặt treo', 'Hoa tai đi cùng'],
  },
  'Vòng tay': {
    title: 'Ánh ngọc ở cổ tay.',
    text: 'Xem độ đều hạt, sắc ngọc và chi tiết khóa trước khi chọn.',
    points: ['Độ đều của hạt', 'Khóa/dây', 'Tông phối cùng'],
  },
  Nhẫn: {
    title: 'Dấu ấn trên bàn tay.',
    text: 'Giữ tỷ lệ vừa đủ nổi, không lấn át vòng tay hoặc hoa tai.',
    points: ['Kích thước', 'Độ cao mặt nhẫn', 'Chi tiết kim loại'],
  },
  'Vòng kiềng': {
    title: 'Sắc ngọc hiện rõ.',
    text: 'Vòng kiềng cần xem kỹ dáng tròn, độ trong và vùng chuyển màu.',
    points: ['Vân ngọc', 'Dáng vòng', 'Đeo đơn'],
  },
}
const TRUST_VALUES = [
  {
    title: 'Ảnh thật',
    description: 'Xem đúng thiết kế, đúng sắc ngọc.',
  },
  {
    title: 'Video tự phát',
    description: 'Cảm nhận độ bóng và chuyển động.',
  },
  {
    title: 'Phối có chủ ý',
    description: 'Gợi ý theo dáng đeo và tông ngọc.',
  },
  {
    title: 'Xác nhận riêng',
    description: 'Ảnh cận trước khi gửi.',
  },
]
export const slugifyVietnamese = (value = '') => {
  const slug = value
    .toString()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug || !/\p{Script=Han}/u.test(value)) return slug
  // Keep existing addresses. Chinese-only names also need a stable ASCII path.
  return 'c-' + Array.from(value.trim(), (c) => c.codePointAt(0).toString(36)).join('-')
}

export const templates = {
  home: ['intro', 'featured', 'trust'],
  collection: ['intro', 'counts', 'filters', 'guide', 'catalog'],
  concierge: ['intro', 'process', 'advice'],
  event: ['intro', 'list'],
  care: ['intro', 'checklist', 'steps'],
  about: ['intro', 'story'],
  contact: ['intro', 'contacts', 'steps', 'closing'],
  product: ['details', 'information', 'related'],
}
export const sectionsFor = (site, route) =>
  site[route]?.sections ?? (templates[route] ?? ['intro']).map((kind) => ({ id: kind, kind }))
export const defaultsFor = (site, route) => {
  const page = site[route] ?? {}
  const steps = [page.step1, page.step2, page.step3].map((text) => ({ text }))
  const defaults = {
    home: {
      trustLabel: 'Cam kết khi chọn ngọc',
      trustTitle: 'Rõ từ ảnh thật.',
      trust: TRUST_VALUES.map(({ title, description }) => ({ title, text: description })),
      all: 'Xem tất cả',
    },
    concierge: {
      cta: 'Yêu cầu tư vấn riêng',
      browse: 'Khám phá bộ sưu tập',
      process: [
        { title: 'Chia sẻ', text: 'Thiết kế, dịp đeo hoặc cảm giác bạn muốn.' },
        { title: 'Xem cận', text: 'Góc vân, dáng đeo và chi tiết cần quan sát.' },
        { title: 'Hoàn thiện', text: 'Một lựa chọn gọn, thanh và có chủ ý.' },
      ],
    },
    care: {
      cta: 'Yêu cầu tư vấn riêng',
      steps,
      checklist: [
        { title: 'Xác nhận', text: 'Ảnh và video cận trước khi gửi.' },
        { title: 'Đóng gói', text: 'Giữ riêng để hạn chế ma sát.' },
        { title: 'Bảo quản', text: 'Lau khô, cất riêng, tránh va đập.' },
      ],
    },
    event: { label: 'EVENT', listLabel: 'Đã tổ chức' },
    about: { cta: 'Bắt đầu phiên tư vấn riêng' },
    contact: {
      label: 'Liên hệ',
      steps,
      stepLabel: 'Phiên tư vấn',
      stepTitle: 'Ba bước ngắn.',
      back: 'Lên đầu trang',
      message: 'Nhắn Zalo',
    },
    product: {
      label: 'Chi tiết đáng chú ý',
      subtitle: 'Nhìn kỹ trước khi chọn.',
      related: 'Phối cùng thiết kế này',
      stepTitle: 'Phiên tư vấn cho thiết kế này',
      steps: ['Yêu cầu tư vấn riêng.', 'Xem thêm góc cận nếu cần.', 'Xác nhận trước khi gửi.'].map(
        (text) => ({ text }),
      ),
    },
  }
  return { ...defaults[route], ...page }
}

export function newCategory(name) {
  return { name, label: '', title: '', text: '', points: [], children: [] }
}
export function categoriesFor(site, products) {
  const names = [...new Set(products.map((p) => p.category).filter(Boolean))]
  const saved =
    site.categories ??
    COMPLEMENT_CATEGORY_ORDER.filter((name) => names.includes(name)).map((name) => ({
      ...newCategory(name),
      label: MATCH_SLOT_LABELS[name],
      ...CATEGORY_GUIDES[name],
    }))
  return [...saved, ...names.filter((n) => !saved.some((c) => c.name === n)).map(newCategory)]
}
export function validName(name, others) {
  const slug = slugifyVietnamese(name)
  return slug && slug !== 'all' && !others.some((other) => slugifyVietnamese(other) === slug)
}

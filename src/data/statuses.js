// Stable identifiers keep existing product assignments intact when labels change.
const defaults = [
  { id: 'available', vi: 'Còn hàng', en: 'Available' },
  { id: 'reserved', vi: 'Đã đặt', en: 'Reserved' },
  { id: 'sold', vi: 'Đã bán', en: 'Sold' },
]
export const statusesFor = (site) => site.statuses ?? defaults

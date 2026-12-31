import test from 'node:test'
import assert from 'node:assert/strict'
import { colourGroups, colourLabel, moodKey, searchIndex, searchKey } from '../src/data/catalogue.js'
import { publicPath } from '../src/data/website.js'

test('a product is searchable by any translated name, a plain Vietnamese spelling or code', () => {
  const translations = [['Thu Mật Đăng', 'Honey Lantern', '秋蜜灯', '秋蜜燈']]
  const index = searchIndex({ translations }, [{ id: 'cnp-145', name: translations[0][0] }])
  for (const q of [...translations[0], 'THU MAT DANG', 'cnp145', 'CNP-145', 'CNP 145', 'CNP‑145']) {
    assert(index.get('cnp-145').includes(searchKey(q)), q)
  }
})

test('filters keep distinct blue and green, handle multiple tones and combine equivalent moods', () => {
  assert.deepEqual(colourGroups('Đế Vương Lục'), ['green'])
  assert.deepEqual(colourGroups('Xanh lam và trắng ngà'), ['blue', 'white'])
  assert.deepEqual(colourGroups('Hồng Phỉ'), ['red'])
  assert.deepEqual(colourGroups('Nâu, nâu sẫm'), ['brown'])
  assert.deepEqual(colourGroups(''), ['other'])
  assert.equal(moodKey('thanh nhã'), moodKey('thanh lịch'))
  assert.equal(colourLabel('green', 'zh-CN'), '绿色')
  assert.equal(colourLabel('green', 'zh'), '綠色')
})

test('static, newly published and external addresses can coexist', () => {
  globalThis.window = {
    cnpPublished: { staticRoutes: new Set(['/', '/collection']), dynamic: ['/product/cnp-999'] },
  }
  try {
    assert.equal(publicPath('/'), '/')
    assert.equal(publicPath('/collection'), '/collection/')
    assert.equal(publicPath('/product/cnp-999'), '/?view=%2Fproduct%2Fcnp-999')
    assert.equal(publicPath('https://example.com'), 'https://example.com')
  } finally {
    delete globalThis.window
  }
})

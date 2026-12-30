import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withCategoryKey } from '../../src/utils/map/report/reportCategoryKey'

test('categoryKey 가 CONSTRUCTION 이면 category 를 되돌리고 대신 온 라벨은 지운다', () => {
  const report = withCategoryKey({ category: 'ETC', customCategoryLabel: '공사·통제', categoryKey: 'CONSTRUCTION' })
  assert.equal(report.category, 'CONSTRUCTION')
  assert.equal(report.customCategoryLabel, undefined)
})

test('그 밖의 제보와 categoryKey 가 없는 옛 서버 응답은 그대로 둔다', () => {
  const etc = { category: 'ETC' as const, customCategoryLabel: '공사·통제' }
  assert.equal(withCategoryKey(etc), etc)
  const booth = { category: 'BOOTH' as const, categoryKey: 'BOOTH' }
  assert.equal(withCategoryKey(booth), booth)
})

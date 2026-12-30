import { test } from 'node:test'
import assert from 'node:assert/strict'

import { insidePlaceText } from '../../src/utils/map/report/insidePlace'
import type { Building } from '../../src/types'

const building = { id: 1, name: '제4공학관 T동', shortName: 'T동', floors: 5 } as Building
const text = (floor: number, placeLabel: string | null) =>
  insidePlaceText(building, floor, placeLabel)

test('건물 안 제보는 건물과 층을 함께 보이고, 설명에 있는 것은 되풀이하지 않는다', () => {
  assert.equal(text(1, '제4공학관 T동'), '제4공학관 T동 1F')
  assert.equal(text(1, '로비 앞'), '제4공학관 T동 1F · 로비 앞')
  assert.equal(text(1, 'T동 1층 로비'), 'T동 1층 로비')
  assert.equal(text(-2, '1층 말고 주차장'), '제4공학관 T동 · 1층 말고 주차장')
  assert.equal(text(3, null), '제4공학관 T동 3F')
})

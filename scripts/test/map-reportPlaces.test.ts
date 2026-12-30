import { test } from 'node:test'
import assert from 'node:assert/strict'

import { reportPlaces } from '../../src/utils/map/report/reportPlaces'

const report = { lat: 37.55, lng: 126.92, floor: null, placeSubtitle: '주점' }

test('대표 핀이 0번이고 추가 핀이 서버 순서로 뒤따른다', () => {
  const extra = { subtitle: '부스', buildingId: null, floor: null, lat: 37.56, lng: 126.93, placeLabel: null }
  const places = reportPlaces({ ...report, extraPlaces: [extra] })
  assert.deepEqual(places.map((p) => p.subtitle), ['주점', '부스'])
})

test('추가 핀이 없는 제보(옛 서버)는 대표 핀 하나', () => {
  assert.equal(reportPlaces(report).length, 1)
})

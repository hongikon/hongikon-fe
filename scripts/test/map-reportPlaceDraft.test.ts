import { test } from 'node:test'
import assert from 'node:assert/strict'

import { resolvePlaceDraft, splitForUpdate } from '../../src/utils/map/report/reportPlaceDraft'

const draft = { key: 0, lat: 37.5512, lng: 126.925, buildingName: null, subtitle: '', floor: 1, placeLabel: null }

test('캠퍼스 밖 장소는 설명이 있어야 하고 층이 없다', () => {
  assert.ok(resolvePlaceDraft(draft, []).problem)
  const written = resolvePlaceDraft({ ...draft, placeLabel: '정문 앞' }, [])
  assert.equal(written.problem, null)
  assert.equal(written.floor, undefined)
})

test('2.5km 밖 장소는 올릴 수 없다', () => {
  assert.ok(resolvePlaceDraft({ ...draft, lat: 37.6, placeLabel: '멀리' }, []).problem)
})

test('대표를 바꾸면 새 대표를 원래 핀 자리에 넣고 mainPlaceIndex 로 자리를 바꾼다', () => {
  const origin = { ...draft, key: 0, origin: { inBuilding: true } }
  const [a, b] = [{ ...draft, key: 1 }, { ...draft, key: 2 }]
  const result = splitForUpdate([b, a, origin])
  assert.equal(result.main.key, 0)
  assert.deepEqual(result.extras.map((p) => p.key), [1, 2])
  assert.equal(result.mainPlaceIndex, 1)
  assert.equal(splitForUpdate([origin, a]).mainPlaceIndex, undefined)
})

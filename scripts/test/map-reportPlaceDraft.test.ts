import { test } from 'node:test'
import assert from 'node:assert/strict'

import { resolvePlaceDraft, splitForUpdate, syncDrafts } from '../../src/utils/map/report/reportPlaceDraft'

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

test('핀 순서를 바꿔도 입력값은 핀을 따라가고, 건물이 바뀐 핀만 장소 설명을 되돌린다', () => {
  const pin = (key: number, buildingName: string | null) => ({ key, lat: 37.55, lng: 126.92, buildingName })
  const prev = [
    { ...pin(1, 'A'), subtitle: '주점', floor: 3, placeLabel: '로비' },
    { ...pin(2, 'B'), subtitle: '부스', floor: -2, placeLabel: '주차장' },
  ]
  const next = syncDrafts(prev, [pin(2, 'B'), pin(1, 'C')])
  assert.deepEqual(next.map((d) => [d.subtitle, d.floor, d.placeLabel]), [['부스', -2, '주차장'], ['주점', 3, null]])
})

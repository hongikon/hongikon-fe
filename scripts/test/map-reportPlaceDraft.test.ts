import { test } from 'node:test'
import assert from 'node:assert/strict'

import { followCenter, resolvePlaceDraft, syncDrafts } from '../../src/utils/map/report/reportPlaceDraft'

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

test('거의 안 움직인 핀은 저장된 건물을 지키고, 옮긴 핀만 원래 핀 표시를 잃는다', () => {
  const pin = { key: 1, lat: 37.55, lng: 126.92, buildingName: 'A' }
  assert.equal(followCenter(pin, { lat: 37.55, lng: 126.92, buildingName: 'B' }), pin)
  assert.equal(followCenter(pin, { lat: 37.551, lng: 126.92, buildingName: 'B' }).buildingName, 'B')
  const prev = [{ ...pin, subtitle: '', floor: 1, placeLabel: null, origin: { inBuilding: true } }]
  assert.ok(syncDrafts(prev, [pin])[0].origin)
  assert.equal(syncDrafts(prev, [{ ...pin, lat: 37.551 }])[0].origin, undefined)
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

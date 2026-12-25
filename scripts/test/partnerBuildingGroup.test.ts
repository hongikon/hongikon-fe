import { test } from 'node:test'
import assert from 'node:assert/strict'

import { groupPartnersByBuilding } from '../../src/utils/map/partner/partners'
import { toMarkers } from '../../src/utils/map/partner/partnerMarker'
import type { Partner } from '../../src/types'

function partner(id: string, lat: number, lng: number): Partner {
  return { id, name: `업체 ${id}`, category: '음식', lat, lng }
}

// 와우산로 44 1층의 두 업체는 좌표가 같다. 멀리 있는 업체는 따로.
const SUBWAY = partner('subway', 37.5483177, 126.923203)
const HAIR = partner('hair', 37.5483177, 126.923203)
const FAR = partner('far', 37.5509682, 126.9236438)

test('같은 좌표의 업체는 한 건물로 묶고 먼저 나온 업체가 대표가 된다', () => {
  const groups = groupPartnersByBuilding([SUBWAY, FAR, HAIR])
  assert.equal(groups.length, 2)
  assert.equal(groups[0].leader.id, 'subway')
  assert.deepEqual(groups[0].members.map((p) => p.id), ['subway', 'hair'])
  assert.deepEqual(groups[1].members.map((p) => p.id), ['far'])
})

test('15m 안이면 묶이고 그보다 멀면 따로 둔다', () => {
  // 위도 0.00008도 ≈ 8.9m, 0.0002도 ≈ 22m
  const near = partner('near', SUBWAY.lat + 0.00008, SUBWAY.lng)
  const apart = partner('apart', SUBWAY.lat + 0.0002, SUBWAY.lng)
  const groups = groupPartnersByBuilding([SUBWAY, near, apart])
  assert.deepEqual(groups.map((g) => g.members.map((p) => p.id)), [['subway', 'near'], ['apart']])
})

test('대표와만 비교해 연쇄로 이어 붙이지 않는다', () => {
  // 10m 간격 세 곳: a-b, b-c 는 가깝지만 a-c 는 20m.
  const a = partner('a', 37.55, 126.92)
  const b = partner('b', 37.55 + 0.00009, 126.92)
  const c = partner('c', 37.55 + 0.00018, 126.92)
  const groups = groupPartnersByBuilding([a, b, c])
  assert.deepEqual(groups.map((g) => g.members.map((p) => p.id)), [['a', 'b'], ['c']])
})

test('묶인 업체가 있을 때만 마커에 memberIds 가 붙는다', () => {
  const markers = toMarkers([SUBWAY, FAR, HAIR])
  assert.equal(markers.length, 2)
  assert.equal(markers[0].id, 'subway')
  assert.deepEqual((markers[0] as { memberIds?: string[] }).memberIds, ['subway', 'hair'])
  assert.equal('memberIds' in markers[1], false)
})

test('빈 목록은 빈 묶음', () => {
  assert.deepEqual(groupPartnersByBuilding([]), [])
  assert.deepEqual(toMarkers([]), [])
})

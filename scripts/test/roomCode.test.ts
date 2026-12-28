import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveRoomCode, roomHint } from '../../src/utils/map/roomCode'

// 층 목록은 서버 db/sync_building_floors_2026_11_10.sql 과 같은 모양(시험에 필요한 건물만).
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => n !== 0)
const B = [
  { code: 'hongik_b', name: 'B동', floorLevels: range(-2, 5) },
  { code: 'hongik_c', name: 'C동', floorLevels: range(1, 8) },
  { code: 'hongik_d', name: 'D동', floorLevels: range(-1, 2) },
  { code: 'hongik_g', name: '학생회관 G동', floorLevels: range(1, 5) },
  { code: 'hongik_p', name: 'P동', floorLevels: range(-2, 4) },
  { code: 'hongik_r', name: '홍문관 R동', floorLevels: [...range(-6, -2), 0, ...range(1, 16)] },
  { code: 'hongik_t', name: 'T동', floorLevels: range(1, 9) },
  { code: 'hongik_u', name: 'U동', floorLevels: range(-2, 4) },
  { code: 'hongik_k', name: 'K동' },
]
const floorOf = (code: string) => {
  const r = resolveRoomCode(code, B)
  return r.kind === 'floor' ? `${r.building.code.slice(7)}${r.floor}` : r.kind === 'unknown' ? r.reason : r.kind
}

test('건물과 층: 세 자리·네 자리·지하·가지번호', () => {
  assert.deepEqual(['C803', 'T0111', 'P208', 'UB201', 'RB408', 'G323-10', 'R1601'].map(floorOf), ['c8', 't1', 'p2', 'u-2', 'r-4', 'g3', 'r16'])
})

test('적는 모양이 달라도 같은 강의실', () => {
  for (const code of ['c803', 'C 803', 'C-803', 'Ｃ８０３', 'C803호', 'C동 803호', 'C동803']) assert.equal(floorOf(code), 'c8', code)
  assert.equal(floorOf('B동 105호'), 'b1')
  assert.equal(floorOf('U-B201'), 'u-2')
  assert.equal(floorOf('G323–10'), 'g3')
})

test('확실하지 않으면 층을 말하지 않는다', () => {
  assert.equal(floorOf('B105'), 'ambiguousB')
  assert.equal(floorOf('DA601'), 'otherCampus')
  for (const code of ['P0205', 'D0103-2', 'T0011', 'K412']) assert.equal(floorOf(code), 'building', code)
  assert.equal(floorOf('R1701'), 'noFloor')
  assert.equal(floorOf('S204'), 'noBuilding') // 지도 자료에 없는 건물
})

test('강의실이 아닌 검색어에는 줄을 만들지 않는다', () => {
  for (const q of ['', '  ', '803', 'C', 'C80', 'C80333', 'X123', 'M101', '씨803', 'C803 T704', '총학생회', '10%할인', 'dance', 'S204']) {
    assert.equal(roomHint(q, B), null, q)
  }
  assert.equal(roomHint('C803', []), null) // 지도 자료를 아직 못 받음
})

test('화면에 적는 말', () => {
  assert.deepEqual(roomHint('RB408', B), { type: 'place', title: '홍문관 R동 지하 4층', note: null, building: B[5], floor: -4 })
  const p = roomHint('P0205', B)
  assert.ok(p?.type === 'place' && p.floor === null && p.note)
  assert.deepEqual(roomHint('R1701', B), { type: 'notice', message: '홍문관 R동에는 17층이 없어요' })
  assert.equal(roomHint('B105', B)?.type, 'notice')
  assert.equal(roomHint('DA601', B)?.type, 'notice')
})

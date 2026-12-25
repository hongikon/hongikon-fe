import test from 'node:test'
import assert from 'node:assert/strict'
import { mapOcrToFormPatch, normalizeOcrClock, parseOcrUtcMs } from '../../src/utils/map/report/reportOcr'
import type { ReportOcrResponse } from '../../src/apis/reports'

const baseOcr: ReportOcrResponse = {
  title: null,
  category: null,
  customCategoryLabel: null,
  buildingId: null,
  buildingName: null,
  floor: null,
  placeLabel: null,
  organizer: null,
  content: null,
  startsAt: null,
  endsAt: null,
  days: [],
  detectedDates: [],
  warnings: [],
  rawText: '',
}

const NOW_KST_DEC20 = Date.parse('2026-12-20T09:54:00Z') // 2026-12-20 18:54 KST

test('타임존 없는 UTC ISO 문자열과 초 포함 시각을 정확히 해석한다', () => {
  assert.equal(parseOcrUtcMs('2026-10-19T01:00:00'), Date.parse('2026-10-19T01:00:00Z'))
  assert.equal(parseOcrUtcMs(null), null)
  assert.equal(normalizeOcrClock('10:00:00'), '10:00')
  assert.equal(normalizeOcrClock('9:30'), '09:30')
  assert.equal(normalizeOcrClock('99:00'), null)
})

test('미대 졸업전시(62일 장기 범위)는 schedule 을 비우고 경고를 남긴다', () => {
  const patch = mapOcrToFormPatch(
    {
      ...baseOcr,
      title: '2026학년도 홍익대학교 미술대학 졸업전시 일정',
      category: 'EVENT',
      startsAt: '2026-10-19T01:00:00',
      endsAt: '2026-12-19T08:00:00',
      warnings: ['일정이 8일을 초과해 전체 기간(2026-10-19 ~ 2026-12-19)으로 채웠어요.'],
    },
    { currentBuilding: null, allowedBuildingFloors: null, offCampus: false, now: Date.parse('2026-10-18T00:00:00Z') },
  )

  assert.equal(patch.title, '2026학년도 홍익대학교 미술대학 졸업전시 일정')
  assert.equal(patch.category, 'EVENT')
  assert.equal(patch.schedule, null)
  assert.ok(patch.warnings.some((w) => w.includes('7일')))
})

test('건물 핀과 OCR 건물이 다르면 장소·층수를 덮어쓰지 않고 불일치 경고를 낸다', () => {
  const patch = mapOcrToFormPatch(
    {
      ...baseOcr,
      title: '석면해체 공사 기간 날짜별 학생 시설 이용 안내',
      buildingId: 2,
      buildingName: '제1공학관 K동',
      floor: 6,
      placeLabel: '제1공학관 K동 6층',
    },
    {
      currentBuilding: { id: 10, name: '제4공학관(T동)' },
      allowedBuildingFloors: null,
      offCampus: false,
      now: NOW_KST_DEC20,
    },
  )

  assert.equal(patch.buildingMismatch, true)
  assert.equal(patch.placeLabel, null)
  assert.equal(patch.floor, null)
  assert.ok(patch.warnings.some((w) => w.includes('제1공학관 K동')))
})

test('유효한 미래 단일 일정과 같은 건물의 지하 층수를 정상 매핑한다', () => {
  const patch = mapOcrToFormPatch(
    {
      ...baseOcr,
      title: '컴공 간식행사',
      category: 'FOOD_TRUCK',
      buildingId: 10,
      buildingName: '제4공학관 T동',
      floor: -1,
      placeLabel: '제4공학관 T동 B1층',
      startsAt: '2026-12-21T01:00:00',
      endsAt: '2026-12-21T08:00:00',
    },
    {
      currentBuilding: { id: 10, name: '제4공학관(T동)' },
      allowedBuildingFloors: null,
      offCampus: false,
      now: NOW_KST_DEC20,
    },
  )

  assert.equal(patch.buildingMismatch, false)
  assert.equal(patch.floor, -1)
  assert.equal(patch.placeLabel, '제4공학관 T동 B1층')
  assert.ok(patch.schedule !== null)
  assert.equal(patch.schedule.days, null)
  assert.equal(patch.schedule.startMs, Date.parse('2026-12-21T01:00:00Z'))
  assert.equal(patch.schedule.endMs, Date.parse('2026-12-21T08:00:00Z'))
})

test('days 배열에 초(:00)가 포함되어도 2일 이상 운영 시간으로 파싱한다', () => {
  const patch = mapOcrToFormPatch(
    {
      ...baseOcr,
      title: '전시 안내',
      category: 'EVENT',
      startsAt: '2026-12-21T01:00:00',
      endsAt: '2026-12-22T08:00:00',
      days: [
        { date: '2026-12-21', start: '10:00:00', end: '17:00:00' },
        { date: '2026-12-22', start: '10:00:00', end: '17:00:00' },
      ],
    },
    { currentBuilding: null, allowedBuildingFloors: null, offCampus: true, now: NOW_KST_DEC20 },
  )

  assert.ok(patch.schedule !== null)
  assert.equal(patch.schedule.days?.length, 2)
})

test('시각 없이 detectedDates 만 있을 때 지난 날짜를 제외하고 오늘~마지막 날로 채운다', () => {
  const patch = mapOcrToFormPatch(
    {
      ...baseOcr,
      title: '석면해체 공사 안내',
      buildingName: '제1공학관 K동',
      detectedDates: [
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
        '2026-12-18',
        '2026-12-19',
        '2026-12-20',
        '2026-12-21',
        '2026-12-23',
      ],
    },
    {
      currentBuilding: { id: 10, name: '제4공학관(T동)' },
      allowedBuildingFloors: null,
      offCampus: false,
      now: Date.parse('2026-12-20T11:34:11Z'), // 2026-12-20 20:34:11 KST
    },
  )

  assert.ok(patch.schedule !== null)
  assert.equal(patch.schedule.days, null)
  assert.equal(patch.schedule.startMs, Date.parse('2026-12-20T11:40:00Z')) // 12/20 20:40 KST
  assert.equal(patch.schedule.endMs, Date.parse('2026-12-23T14:50:00Z')) // 12/23 23:50 KST
  assert.ok(patch.warnings.some((w) => w.includes('지난 날짜')))
  assert.ok(patch.warnings.some((w) => w.includes('실제 시작·종료 시각')))
})
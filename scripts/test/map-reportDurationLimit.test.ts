import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canRunDaily, scheduleError } from '../../src/utils/map/report/reportSchedule'

const DAY = 24 * 60 * 60 * 1000
const now = Date.parse('2026-12-01T03:00:00Z')

test('공사·통제는 90일까지, 다른 카테고리는 7일까지', () => {
  assert.equal(scheduleError(now, now + 90 * DAY, now, 'CONSTRUCTION'), null)
  assert.match(scheduleError(now, now + 91 * DAY, now, 'CONSTRUCTION') ?? '', /90일/)
  assert.match(scheduleError(now, now + 8 * DAY, now, 'BOOTH') ?? '', /7일/)
})

test('날짜별 운영 시간은 8일까지만 쓸 수 있다', () => {
  assert.equal(canRunDaily(now, now + 7 * DAY), true)
  assert.equal(canRunDaily(now, now + 8 * DAY), false)
})

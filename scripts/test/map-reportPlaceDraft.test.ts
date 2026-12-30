import { test } from 'node:test'
import assert from 'node:assert/strict'

import { resolvePlaceDraft } from '../../src/utils/map/report/reportPlaceDraft'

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

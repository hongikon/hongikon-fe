import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isInsideBuilding } from '../../src/utils/common/geo'

const square = (x: number): [number, number][] => [[0, x], [0, x + 1], [1, x + 1], [1, x]]

test('건물 안: 외곽선이나 떨어진 덩어리 안이면 true', () => {
  const building = { boundary: square(0), extraBoundaries: [square(5)] }
  assert.equal(isInsideBuilding({ lat: 0.5, lng: 0.5 }, building), true)
  assert.equal(isInsideBuilding({ lat: 0.5, lng: 5.5 }, building), true)
  assert.equal(isInsideBuilding({ lat: 0.5, lng: 3 }, building), false)
  assert.equal(isInsideBuilding({ lat: 0.5, lng: 0.5 }, {}), false)
})

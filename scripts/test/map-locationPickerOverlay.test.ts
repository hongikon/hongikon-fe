import { test } from 'node:test'
import assert from 'node:assert/strict'
import { locationText } from '../../src/utils/map/picker/locationPickerOverlay'
import type { Building } from '../../src/types'

const buildings = [{ name: 'R동', boundary: [[0, 0], [0, 1], [1, 1], [1, 0]] }] as unknown as Building[]
const at = (lng: number) => ({ lat: 0.5, lng, buildingName: 'R동' })

test('제보 핀: 건물 안이면 건물명, 밖이면 근처. 다른 용도는 늘 근처', () => {
  assert.equal(locationText('report', at(0.5), null, buildings), 'R동')
  assert.equal(locationText('report', at(2), null, buildings), 'R동 근처')
  assert.equal(locationText('partner', at(0.5), null, buildings), 'R동 근처')
})

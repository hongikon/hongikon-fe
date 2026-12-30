import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearPlaceText } from '../../src/utils/map/report/nearPlace'

test('근처 제보 장소 문구', () => {
  assert.equal(nearPlaceText('홍문관 R동', null), '홍문관 R동 근처')
  assert.equal(nearPlaceText('홍문관 R동', '운동장'), '운동장(홍문관 R동 근처)')
  assert.equal(nearPlaceText('홍문관 R동', '홍문관 R동 근처'), '홍문관 R동 근처')
  assert.equal(nearPlaceText('홍문관 R동', '홍문관 앞', '홍문관'), '홍문관 앞')
})

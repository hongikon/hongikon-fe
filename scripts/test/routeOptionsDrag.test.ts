import { test } from 'node:test'
import assert from 'node:assert/strict'

import { dragTargetIndex } from '../../src/utils/map/route/routeOptions'

test('웹 끌어 넘기기: 카드 폭 15% 넘게 끌면 끈 방향으로 넘기고, 아니면 제자리', () => {
  const page = 400
  assert.equal(dragTargetIndex(0, -50, page, 3), 0, '짧게 끌면 제자리')
  assert.equal(dragTargetIndex(0, -70, page, 3), 1, '왼쪽으로 끌면 다음 카드')
  assert.equal(dragTargetIndex(1, 70, page, 3), 0, '오른쪽으로 끌면 이전 카드')
  assert.equal(dragTargetIndex(0, -820, page, 3), 2, '멀리 끌면 그만큼')
  assert.equal(dragTargetIndex(2, -300, page, 3), 2, '마지막에서 더 넘기지 않는다')
  assert.equal(dragTargetIndex(0, 300, page, 3), 0, '처음에서 앞으로 넘기지 않는다')
  assert.equal(dragTargetIndex(0, -300, page, 1), 0, '카드가 하나면 그대로')
})

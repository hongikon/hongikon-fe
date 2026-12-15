import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isConsented } from '../../src/utils/ask/consentState'

const base = { serverReachable: true, localConsented: false, current: 'v2' }

test('서버에 지금 판이 있으면 기기가 비어 있어도 동의한 것', () => {
  assert.equal(isConsented({ ...base, serverVersion: 'v2' }), true)
})

test('서버에 옛 판만 있거나 없으면 다시 묻는다', () => {
  assert.equal(isConsented({ ...base, serverVersion: 'v1' }), false)
  assert.equal(isConsented({ ...base, serverVersion: null }), false)
})

test('서버를 읽었으면 기기의 동의는 쓰지 않는다(같은 기기를 쓰는 다른 계정)', () => {
  assert.equal(isConsented({ ...base, serverVersion: null, localConsented: true }), false)
})

test('서버를 못 읽으면 기기에 있는 동의만 본다', () => {
  assert.equal(isConsented({ ...base, serverReachable: false, serverVersion: undefined, localConsented: true }), true)
  assert.equal(isConsented({ ...base, serverReachable: false, serverVersion: undefined }), false)
})

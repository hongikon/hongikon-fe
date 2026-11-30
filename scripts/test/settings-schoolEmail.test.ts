import { test } from 'node:test'
import assert from 'node:assert/strict'

import { splitSchoolEmail } from '../../src/utils/settings/schoolEmail'

test('splitSchoolEmail: 아이디만 적으면 고른 도메인을 붙인다', () => {
  assert.deepEqual(splitSchoolEmail(' B123456 ', 'g.hongik.ac.kr'), { local: 'b123456', domain: 'g.hongik.ac.kr' })
})

test('splitSchoolEmail: 주소 전체를 붙여 넣으면 그 도메인으로 바꾼다', () => {
  assert.deepEqual(splitSchoolEmail('hong.gd@mail.hongik.ac.kr', 'g.hongik.ac.kr'), { local: 'hong.gd', domain: 'mail.hongik.ac.kr' })
})

test('splitSchoolEmail: 학교 메일이 아니거나 별칭·이상한 아이디는 문구를 돌려준다', () => {
  assert.equal(typeof splitSchoolEmail('b123@gmail.com', 'g.hongik.ac.kr'), 'string')
  assert.equal(typeof splitSchoolEmail('b123@hongik.ac.kr', 'g.hongik.ac.kr'), 'string')
  assert.match(splitSchoolEmail('b123+1', 'g.hongik.ac.kr') as string, /별칭/)
  assert.equal(typeof splitSchoolEmail('', 'g.hongik.ac.kr'), 'string')
  assert.equal(typeof splitSchoolEmail('.b123', 'g.hongik.ac.kr'), 'string')
  assert.equal(typeof splitSchoolEmail('홍길동', 'g.hongik.ac.kr'), 'string')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildGoogleConfigureParams, buildGoogleLoginRequest } from '../../src/lib/googleSignInFlow'
import { SCHOOL_GOOGLE_DOMAIN, schoolGoogleErrorMessage } from '../../src/utils/settings/schoolGoogle'

const HASHED = 'a'.repeat(64)

test('configure 인자: 학교 인증만 hostedDomain 을 넣고, 로그인은 키 자체가 없다', () => {
  assert.equal(SCHOOL_GOOGLE_DOMAIN, 'g.hongik.ac.kr')
  assert.deepEqual(buildGoogleConfigureParams('web', 'ios', HASHED, SCHOOL_GOOGLE_DOMAIN), {
    webClientId: 'web',
    iosClientId: 'ios',
    nonce: HASHED,
    hostedDomain: 'g.hongik.ac.kr',
  })
  assert.equal('hostedDomain' in buildGoogleConfigureParams('web', 'ios', HASHED), false)
})

test('오류 문구: 다른 도메인 계정(Android 패키지가 던지는 영어 문구)', () => {
  const error = Object.assign(
    new Error('Signed-in account is not in the required Google Workspace domain (g.hongik.ac.kr). Validate the JWT hd claim on your backend.'),
    { code: 'ONE_TAP_START_FAILED' },
  )
  assert.match(schoolGoogleErrorMessage(error), /학교 Google 계정\(@g\.hongik\.ac\.kr\)이 아니에요/)
})

test('오류 문구: 기기에 구글 계정이 없음(buildGoogleLoginRequest 가 실제로 던지는 오류)', () => {
  let thrown: unknown
  try {
    buildGoogleLoginRequest({ type: 'noSavedCredentialFound', data: null }, 'raw')
  } catch (error) {
    thrown = error
  }
  assert.match(schoolGoogleErrorMessage(thrown), /계정을 찾지 못했어요/)
})

test('오류 문구: Play 서비스 없음, 그 밖의 오류는 원문을 보이지 않는다', () => {
  assert.match(schoolGoogleErrorMessage({ code: 'PLAY_SERVICES_NOT_AVAILABLE', message: 'x' }), /Play 서비스/)
  const fallback = schoolGoogleErrorMessage(new Error('native detail'))
  assert.doesNotMatch(fallback, /native detail/)
  for (const other of [null, undefined, 'x', {}]) assert.equal(schoolGoogleErrorMessage(other), fallback)
})

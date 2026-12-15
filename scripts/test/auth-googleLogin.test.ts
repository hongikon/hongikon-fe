import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  buildGoogleConfigureParams,
  buildGoogleLoginRequest,
  createGoogleNonce,
  GoogleSignInCanceledError,
  isGoogleSignInCanceled,
} from '../../src/lib/googleSignInFlow'
import { createAppleNonce, sha256Hex } from '../../src/lib/appleNonce'
import { GOOGLE_IOS_CLIENT_IDS, GOOGLE_WEB_CLIENT_ID, googleIosUrlScheme } from '../../src/constants/googleAuth'
import { toLoginProvider } from '../../src/utils/auth/loginProvider'
import { pickLoginHandler } from '../../src/utils/auth/welcomeScreen'
import { accountInfoFor } from '../../src/utils/auth/consent/privacyProcessingNotice'

const RAW = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

test('구글 nonce: Apple 과 같은 규칙(원본은 서버로, sha256 소문자 16진수 64자는 구글로)', () => {
  const nonce = createGoogleNonce(() => RAW)
  assert.equal(nonce.raw, RAW)
  assert.equal(nonce.hashed, createHash('sha256').update(RAW).digest('hex'))
  assert.equal(nonce.hashed, sha256Hex(RAW))
  assert.match(nonce.hashed, /^[0-9a-f]{64}$/)
  assert.deepEqual(nonce, createAppleNonce(() => RAW))
  // 난수 형식이 틀리면(짧거나 16진수가 아님) Apple 과 같이 거절한다.
  assert.throws(() => createGoogleNonce(() => 'abc'))
})

test('구글 nonce: 시도마다 새 값', () => {
  const a = createGoogleNonce()
  const b = createGoogleNonce()
  assert.notEqual(a.raw, b.raw)
  assert.notEqual(a.hashed, b.hashed)
})

test('configure 인자: 해시 nonce 만 받고 scopes·offlineAccess 는 넘기지 않는다', () => {
  const hashed = sha256Hex(RAW)
  const params = buildGoogleConfigureParams(GOOGLE_WEB_CLIENT_ID, GOOGLE_IOS_CLIENT_IDS.production, hashed)
  assert.deepEqual(params, {
    webClientId: GOOGLE_WEB_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_IDS.production,
    nonce: hashed,
  })
  assert.equal('scopes' in params, false)
  assert.equal('offlineAccess' in params, false)
  // 원본을 실수로 넘기거나(64자 16진수가 아닌 값) 대문자면 막는다.
  assert.throws(() => buildGoogleConfigureParams(GOOGLE_WEB_CLIENT_ID, undefined, 'not-a-hash'))
  assert.throws(() => buildGoogleConfigureParams(GOOGLE_WEB_CLIENT_ID, undefined, hashed.toUpperCase()))
})

test('configure 인자: iOS 클라이언트 ID 가 없으면(Android) null 이 아니라 키 없이(undefined) 넘긴다', () => {
  const hashed = sha256Hex(RAW)
  for (const missing of [undefined, '']) {
    const params = buildGoogleConfigureParams(GOOGLE_WEB_CLIENT_ID, missing, hashed)
    assert.deepEqual(params, { webClientId: GOOGLE_WEB_CLIENT_ID, nonce: hashed })
    assert.equal('iosClientId' in params, false)
    assert.equal(params.iosClientId, undefined)
    assert.notEqual(params.iosClientId, null)
  }
})

test('응답 해석: 취소({ type: cancelled })는 취소 오류로 바꿔 던진다', () => {
  let thrown: unknown
  try {
    buildGoogleLoginRequest({ type: 'cancelled', data: null }, RAW)
  } catch (error) {
    thrown = error
  }
  assert.ok(thrown instanceof GoogleSignInCanceledError)
  assert.equal(isGoogleSignInCanceled(thrown), true)
})

test('응답 해석: 성공이면 ID 토큰과 원본 nonce', () => {
  assert.deepEqual(buildGoogleLoginRequest({ type: 'success', data: { idToken: 'id.token.jwt' } }, RAW), {
    idToken: 'id.token.jwt',
    nonce: RAW,
  })
})

test('응답 해석: 계정 없음·빈 토큰은 취소가 아닌 일반 실패', () => {
  for (const response of [
    { type: 'noSavedCredentialFound', data: null },
    { type: 'success', data: null },
    { type: 'success', data: { idToken: '' } },
  ]) {
    let thrown: unknown
    try {
      buildGoogleLoginRequest(response, RAW)
    } catch (error) {
      thrown = error
    }
    assert.ok(thrown instanceof Error)
    assert.equal(isGoogleSignInCanceled(thrown), false)
  }
})

test('취소 판별: 다른 오류는 취소가 아니다', () => {
  assert.equal(isGoogleSignInCanceled(new Error('x')), false)
  assert.equal(isGoogleSignInCanceled({ code: 'ERR_REQUEST_CANCELED' }), false)
  assert.equal(isGoogleSignInCanceled(null), false)
})

test('iOS URL scheme: 변형별 iOS 클라이언트 ID 를 뒤집은 값', () => {
  assert.equal(
    googleIosUrlScheme(GOOGLE_IOS_CLIENT_IDS.production),
    'com.googleusercontent.apps.504827089481-b77nvr5agfkjs62f1fhpclghu1ipsdqt',
  )
  assert.equal(
    googleIosUrlScheme(GOOGLE_IOS_CLIENT_IDS.preview),
    'com.googleusercontent.apps.504827089481-31u7dr7jm7ttc41sk7hbo3gj2698uean',
  )
  assert.equal(
    googleIosUrlScheme(GOOGLE_IOS_CLIENT_IDS.development),
    'com.googleusercontent.apps.504827089481-rloa1csr2c2lv9simh8dqkn2ailv72na',
  )
  assert.throws(() => googleIosUrlScheme('not-a-client-id'))
})

test('저장된 로그인 종류: 없으면 카카오(기존), 아는 값은 그대로, 모르는 값은 카카오로 바꾸지 않는다', () => {
  assert.equal(toLoginProvider(null), 'kakao')
  assert.equal(toLoginProvider(''), 'kakao')
  assert.equal(toLoginProvider('kakao'), 'kakao')
  assert.equal(toLoginProvider('apple'), 'apple')
  assert.equal(toLoginProvider('google'), 'google')
  assert.equal(toLoginProvider('demo'), 'demo')
  assert.equal(toLoginProvider('naver'), null)
})

test('로그인 버튼 분기: 종류마다 제 처리 함수', () => {
  const handlers = { apple: 'A', kakao: 'K', google: 'G' }
  assert.equal(pickLoginHandler('apple', handlers), 'A')
  assert.equal(pickLoginHandler('kakao', handlers), 'K')
  assert.equal(pickLoginHandler('google', handlers), 'G')
})

test('가입 안내 문구: 구글은 이메일을 적지 않는다', () => {
  assert.equal(accountInfoFor('google'), '구글 계정 식별자와 닉네임(이름이 있으면)')
  assert.doesNotMatch(accountInfoFor('google'), /이메일/)
  assert.match(accountInfoFor(null), /구글 계정 식별자/)
  assert.equal(accountInfoFor('kakao'), '카카오 회원번호와 닉네임')
  assert.equal(accountInfoFor('apple'), 'Apple 사용자 식별자와 공유한 경우 이름')
})

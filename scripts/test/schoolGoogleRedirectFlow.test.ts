import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSchoolGoogleAuthUrl, isPopupCallbackHash, parseSchoolGoogleCallback, POPUP_STATE_PREFIX } from '../../src/lib/schoolGoogleRedirectFlow'

test('인증 주소에 ID 토큰·nonce·state·학교 도메인이 들어간다', () => {
  const url = new URL(
    buildSchoolGoogleAuthUrl({
      clientId: 'cid.apps.googleusercontent.com',
      redirectUri: 'https://hongikon.com/auth/google/callback',
      hashedNonce: 'a'.repeat(64),
      state: 'st',
      hostedDomain: 'g.hongik.ac.kr',
    }),
  )
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth')
  assert.equal(url.searchParams.get('response_type'), 'id_token')
  assert.equal(url.searchParams.get('scope'), 'openid email')
  assert.equal(url.searchParams.get('redirect_uri'), 'https://hongikon.com/auth/google/callback')
  assert.equal(url.searchParams.get('nonce'), 'a'.repeat(64))
  assert.equal(url.searchParams.get('hd'), 'g.hongik.ac.kr')
  assert.equal(url.searchParams.get('state'), 'st')
})

test('돌아온 조각에서 ID 토큰을 꺼낸다', () => {
  assert.deepEqual(parseSchoolGoogleCallback('#id_token=tok&state=st', 'st'), { kind: 'ok', idToken: 'tok' })
})

test('state 가 다르거나 없거나 토큰이 없으면 오류', () => {
  assert.equal(parseSchoolGoogleCallback('#id_token=tok&state=other', 'st').kind, 'error')
  assert.equal(parseSchoolGoogleCallback('#id_token=tok&state=st', null).kind, 'error')
  assert.equal(parseSchoolGoogleCallback('#state=st', 'st').kind, 'error')
})

test('사용자가 거절하면 취소, 다른 오류는 오류', () => {
  assert.equal(parseSchoolGoogleCallback('#error=access_denied&state=st', 'st').kind, 'canceled')
  assert.equal(parseSchoolGoogleCallback('#error=server_error&state=st', 'st').kind, 'error')
})

test('팝업 콜백은 state 앞머리로 알아본다', () => {
  assert.equal(isPopupCallbackHash(`#id_token=a&state=${POPUP_STATE_PREFIX}abc`), true)
  assert.equal(isPopupCallbackHash('#id_token=a&state=abc'), false)
  assert.equal(isPopupCallbackHash(''), false)
})

/**
 * 학교 Google 인증의 '이동 방식' 순수 함수(React Native 의존 없음 — `pnpm test` 로 바로 테스트한다). 웹을 다루는 쪽은 schoolGoogleRedirect.ts.
 *
 * Google 팝업(GSI 버튼)은 사파리·시크릿 창처럼 서드파티 쿠키가 막힌 곳에서 결과를 못 넘기고 흰 화면에서 멈춘다(12-16 확인).
 * 그런 브라우저는 Apple 웹 로그인처럼 Google 인증 페이지로 이동했다가 `/auth/google/callback#id_token=…&state=…` 으로 돌아온다.
 * nonce 는 Apple·네이티브와 같다: 원본은 이 탭에 두고 Google 에는 sha256 을 넘기며, 서버에는 원본을 보낸다.
 */

export const SCHOOL_GOOGLE_CALLBACK_PATH = '/auth/google/callback'

export interface SchoolGoogleAuthUrlInput {
  clientId: string
  /** 이 사이트의 콜백 주소(예: https://hongikon.com/auth/google/callback). Google 콘솔의 승인된 리디렉션 URI 에 등록돼 있어야 한다. */
  redirectUri: string
  hashedNonce: string
  state: string
  hostedDomain: string
}

/** Google 인증 페이지 주소. ID 토큰만 받는다(openid email — 이름·사진은 요청하지 않는다). */
export function buildSchoolGoogleAuthUrl(input: SchoolGoogleAuthUrlInput): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: 'id_token',
    scope: 'openid email',
    nonce: input.hashedNonce,
    state: input.state,
    hd: input.hostedDomain,
    prompt: 'select_account',
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export type SchoolGoogleCallback =
  | { kind: 'ok'; idToken: string }
  | { kind: 'canceled' }
  | { kind: 'error'; message: string }

/** 돌아온 주소의 #조각을 해석한다. 보낸 state 와 다르면 다른 사이트가 만든 콜백이므로 버린다. */
export function parseSchoolGoogleCallback(hash: string, expectedState: string | null): SchoolGoogleCallback {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const error = params.get('error')
  if (error === 'access_denied') return { kind: 'canceled' }
  if (error) return { kind: 'error', message: 'Google 로그인을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요.' }
  const idToken = params.get('id_token')
  if (!expectedState || params.get('state') !== expectedState || !idToken) {
    return { kind: 'error', message: 'Google 로그인 정보가 맞지 않아요. 처음부터 다시 시도해 주세요.' }
  }
  return { kind: 'ok', idToken }
}

/** 팝업으로 연 로그인의 state 앞머리. Google 을 다녀오면 window.opener·window.name 이 끊길 수 있어 state 로 알아본다. */
export const POPUP_STATE_PREFIX = 'p.'

export function isPopupCallbackHash(hash: string): boolean {
  return new URLSearchParams(hash.replace(/^#/, '')).get('state')?.startsWith(POPUP_STATE_PREFIX) === true
}

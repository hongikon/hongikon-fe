/**
 * 구글 로그인의 nonce·설정값·응답 해석을 맡는 순수 함수들(React Native 의존 없음 — `pnpm test` 로 바로 테스트한다).
 * 네이티브 모듈을 부르는 쪽은 src/lib/googleAuth.ts.
 *
 * nonce 규칙은 Apple 과 같다(src/lib/appleNonce.ts 를 그대로 쓴다):
 * - 앱이 무작위 원본(raw) nonce 를 만든다.
 * - 구글 SDK 에는 sha256hex(raw)(소문자 16진수 64자)를 넘긴다. 구글은 받은 값을 그대로 ID 토큰의 nonce 클레임에 넣는다.
 * - 서버(POST /auth/google)에는 원본을 보낸다. 서버가 sha256 해서 토큰 값과 맞춰 본다.
 */
import { createAppleNonce, type AppleNonce, type RandomHexSource } from './appleNonce'

/** 로그인 시도 한 번에 쓰는 nonce. 생성 규칙은 Apple 과 같아 createAppleNonce 를 그대로 부른다. */
export function createGoogleNonce(randomHex?: RandomHexSource): AppleNonce {
  return randomHex ? createAppleNonce(randomHex) : createAppleNonce()
}

/** 라이브러리 configure() 에 넘기는 값 중 우리가 쓰는 것(타입을 패키지에서 import 하지 않으려고 따로 둔다). */
export interface GoogleConfigureParams {
  webClientId: string
  iosClientId: string | null
  nonce: string
}

/**
 * configure() 인자. nonce 에는 해시값을 넣는다(원본이 아니다). 라이브러리는 nonce 가 비어 있을 때만 스스로 만들므로
 * 항상 채워 넘긴다. scopes·offlineAccess 는 넘기지 않는다 — 넘기면 Android 가 로그인 뒤 추가 권한 창을 띄우고,
 * 서버는 ID 토큰만 쓴다(구글 SDK 의 기본 범위 openid·email·profile 은 이 라이브러리에서 줄일 수 없다).
 */
export function buildGoogleConfigureParams(
  webClientId: string,
  iosClientId: string | null,
  hashedNonce: string,
): GoogleConfigureParams {
  if (!/^[0-9a-f]{64}$/.test(hashedNonce)) throw new Error('구글에 넘길 nonce 는 sha256 소문자 16진수 64자여야 합니다.')
  return { webClientId, iosClientId, nonce: hashedNonce }
}

/** 사용자가 구글 로그인 창을 닫았다. 오류가 아니라 웰컴 화면은 {@link isGoogleSignInCanceled} 로 걸러 아무것도 띄우지 않는다. */
export class GoogleSignInCanceledError extends Error {
  readonly code = 'GOOGLE_SIGN_IN_CANCELED'
  constructor() {
    super('구글 로그인이 취소됐어요.')
    this.name = 'GoogleSignInCanceledError'
  }
}

/** 사용자가 구글 로그인 창을 닫아 취소했는지(조용히 넘어갈 오류). */
export function isGoogleSignInCanceled(error: unknown): boolean {
  return error instanceof GoogleSignInCanceledError
}

/** presentExplicitSignIn() 응답 중 쓰는 부분. */
export interface GoogleSignInResponseLike {
  type: string
  data: { idToken: string } | null
}

/** `POST /auth/google` 요청 본문. */
export interface GoogleLoginRequestBody {
  idToken: string
  /** 원본 nonce(해시 전) */
  nonce: string
}

/**
 * presentExplicitSignIn() 응답을 서버 요청 본문으로 바꾼다.
 * - 'cancelled': 라이브러리는 취소를 던지지 않고 이 값으로 돌려준다 → {@link GoogleSignInCanceledError} 를 던진다.
 * - 'noSavedCredentialFound': 기기에 쓸 수 있는 구글 계정이 없다 → 일반 실패.
 * - 'success' 인데 idToken 이 비었으면 일반 실패.
 */
export function buildGoogleLoginRequest(response: GoogleSignInResponseLike, rawNonce: string): GoogleLoginRequestBody {
  if (response.type === 'cancelled') throw new GoogleSignInCanceledError()
  if (response.type !== 'success') throw new Error(`구글 로그인 응답을 받지 못했습니다(${response.type}).`)
  const idToken = response.data?.idToken
  if (!idToken) throw new Error('구글 로그인 응답에 ID 토큰이 없습니다.')
  return { idToken, nonce: rawNonce }
}

/**
 * 구글 로그인의 nonce·설정값·응답 해석을 맡는 순수 함수들(React Native 의존 없음 — `pnpm test` 로 바로 테스트한다).
 * 네이티브 모듈을 부르는 쪽은 src/lib/googleAuth.ts.
 *
 * nonce 규칙은 Apple 과 같다(src/lib/appleNonce.ts 를 그대로 쓴다):
 * - 앱이 무작위 원본(raw) nonce 를 만든다.
 * - 구글 SDK 에는 sha256hex(raw)(소문자 16진수 64자)를 넘긴다. 구글은 받은 값을 그대로 ID 토큰의 nonce 클레임에 넣는다.
 * - 서버(POST /auth/google)에는 원본을 보낸다. 서버가 sha256 해서 토큰 값과 맞춰 본다.
 */
// 라이브러리의 실제 타입. `import type` 이라 빌드(Metro·Node 테스트)에서 통째로 지워져 런타임 import 가 생기지 않는다
// (옛 바이너리 보호 — src/lib/googleAuth.ts). 값(함수·객체)을 이 패키지에서 import 하지 말 것.
import type { OneTapConfigureParams, OneTapResponse, OneTapSuccessData } from 'react-native-nitro-google-signin'
import { createAppleNonce, type AppleNonce, type RandomHexSource } from './appleNonce'

/** 로그인 시도 한 번에 쓰는 nonce. 생성 규칙은 Apple 과 같아 createAppleNonce 를 그대로 부른다. */
export function createGoogleNonce(randomHex?: RandomHexSource): AppleNonce {
  return randomHex ? createAppleNonce(randomHex) : createAppleNonce()
}

/**
 * 라이브러리 configure() 인자 중 우리가 채우는 것. 실제 타입(OneTapConfigureParams)에서 골라 와 어긋나면 tsc 가 잡는다.
 * 실제 타입은 `iosClientId?: string | null`, `nonce?: string | null` 이지만 우리는 nonce 를 늘 채우고,
 * iosClientId 는 값이 없으면(Android) null 이 아니라 키를 빼서(undefined) 넘긴다.
 */
export type GoogleConfigureParams = Pick<OneTapConfigureParams, 'webClientId' | 'iosClientId' | 'hostedDomain'> & {
  nonce: NonNullable<OneTapConfigureParams['nonce']>
}

/**
 * configure() 인자. nonce 에는 해시값을 넣는다(원본이 아니다). 라이브러리는 nonce 가 비어 있을 때만 스스로 만들므로
 * 항상 채워 넘긴다. iosClientId 는 iOS 에서만 주고, 없으면 키를 넣지 않는다(undefined).
 * hostedDomain 은 학교 인증만 준다. 로그인은 넣지 않으며, 키가 없으면 네이티브가 이전 값을 지운다.
 * scopes·offlineAccess 는 넘기지 않는다 — 넘기면 Android 가 로그인 뒤 추가 권한 창을 띄우고,
 * 서버는 ID 토큰만 쓴다(구글 SDK 의 기본 범위 openid·email·profile 은 이 라이브러리에서 줄일 수 없다).
 */
export function buildGoogleConfigureParams(
  webClientId: string,
  iosClientId: string | undefined,
  hashedNonce: string,
  hostedDomain?: string,
): GoogleConfigureParams {
  if (!/^[0-9a-f]{64}$/.test(hashedNonce)) throw new Error('구글에 넘길 nonce 는 sha256 소문자 16진수 64자여야 합니다.')
  const params: GoogleConfigureParams = { webClientId, nonce: hashedNonce }
  if (iosClientId) params.iosClientId = iosClientId
  if (hostedDomain) params.hostedDomain = hostedDomain
  return params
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

/**
 * presentExplicitSignIn() 응답(실제 타입 OneTapResponse) 중 쓰는 부분. type 은 실제 유니온
 * ('success' | 'noSavedCredentialFound' | 'cancelled') 그대로이고, OneTapResponse 는 이 타입에 그대로 들어간다.
 */
export interface GoogleSignInResponseLike {
  type: OneTapResponse['type']
  data: Pick<OneTapSuccessData, 'idToken'> | null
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

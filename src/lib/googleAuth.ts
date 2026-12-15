import { Platform, TurboModuleRegistry } from 'react-native'
import Constants from 'expo-constants'
// 실제 타입만 가져온다. `import type` 은 빌드에서 지워져 런타임 import 가 생기지 않는다(아래 옛 바이너리 설명).
// 런타임에는 아래 getPackage() 의 require 만 패키지를 불러온다 — 값 import 를 더하지 말 것.
import type * as GoogleSignInModule from 'react-native-nitro-google-signin'
import type { GoogleSignInButtonProps } from 'react-native-nitro-google-signin'
import type * as NitroModulesModule from 'react-native-nitro-modules'
import { GOOGLE_WEB_CLIENT_ID } from '../constants/googleAuth'
import { buildGoogleConfigureParams, buildGoogleLoginRequest, createGoogleNonce, type GoogleLoginRequestBody } from './googleSignInFlow'

export { isGoogleSignInCanceled } from './googleSignInFlow'

/**
 * 구글 로그인(iOS·Android). react-native-nitro-google-signin 을 쓴다.
 *
 * 왜 패키지를 맨 위에서 import 하지 않나(src/lib/appleAuth.ts 와 같은 이유):
 * 이미 깔린 앱은 OTA(runtimeVersion = appVersion)로 새 JS 만 받는다. 그 바이너리에는 NitroModules 와
 * NitroGoogleSignin 네이티브 코드가 없다. 두 패키지 모두 불러오는 순간 네이티브 쪽을 찾다가 없으면 throw 하므로
 * (react-native-nitro-modules 는 TurboModule 'NitroModules' 를 getEnforcing 으로, 구글 패키지는 모듈 맨 위에서
 * createHybridObject('NitroGoogleSignin') 를 부른다) 맨 위에서 import 하면 구버전 바이너리에서 앱 시작이 깨질 수 있다.
 * 그래서 iOS·Android 이고 네이티브 쪽이 있을 때만 `require` 하고, 판별과 require 전체를 try/catch 로 감싸
 * 어떤 오류든 '없음'(버튼 숨김)으로 처리한다. 웹은 늘 없음이다.
 */

/** 패키지에서 쓰는 것만. 타입은 패키지의 실제 선언(typeof)이라 라이브러리가 바뀌면 tsc 가 잡는다. */
type GoogleSignInPackage = Pick<typeof GoogleSignInModule, 'GoogleOneTapSignIn' | 'GoogleSignInButton'>

/** 공식 버튼(iOS GIDSignInButton, Android Play 서비스 브랜딩 버튼)의 실제 props. colorScheme·size·disabled 는 필수다. */
export type GoogleButtonProps = GoogleSignInButtonProps

/** 공식 버튼 컴포넌트의 실제 타입. */
export type GoogleButtonComponent = GoogleSignInPackage['GoogleSignInButton']

// undefined = 아직 찾아보지 않음, null = 없음(웹·구버전 바이너리·설정 누락).
let cached: GoogleSignInPackage | null | undefined

/** app.config.ts 가 변형(개발·테스트·운영)별로 넣어 준 iOS 클라이언트 ID. Android 는 쓰지 않는다. */
function iosClientId(): string | undefined {
  const value = Constants.expoConfig?.extra?.googleIosClientId
  return typeof value === 'string' && value ? value : undefined
}

function getPackage(): GoogleSignInPackage | null {
  if (cached !== undefined) return cached
  cached = null
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return cached
  try {
    if (Platform.OS === 'ios' && !iosClientId()) return cached
    // 1. Nitro 의 TurboModule 이 없으면(구버전 바이너리) require 하지 않는다. get 은 없으면 throw 대신 null.
    if (!TurboModuleRegistry.get('NitroModules')) return cached
    // 2. Nitro 는 있어도 구글 로그인 네이티브 객체가 없을 수 있다(다른 Nitro 패키지만 든 바이너리).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nitro = require('react-native-nitro-modules') as Pick<typeof NitroModulesModule, 'NitroModules'>
    if (!nitro.NitroModules.hasHybridObject('NitroGoogleSignin')) return cached
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('react-native-nitro-google-signin') as GoogleSignInPackage
  } catch {
    cached = null
  }
  return cached
}

/**
 * 이 기기에서 구글 로그인 버튼을 보여도 되는지. iOS·Android 이면서 네이티브 모듈이 있을 때만 true, 웹은 false.
 * 판별 중 어떤 오류가 나도 false(버튼 숨김)다.
 */
export function isGoogleSignInAvailable(): boolean {
  try {
    return getPackage() !== null
  } catch {
    return false
  }
}

/** 구글 공식 버튼 컴포넌트. 모듈이 없으면 null(그땐 버튼을 그리지 않는다). */
export function getGoogleButton(): GoogleButtonComponent | null {
  return getPackage()?.GoogleSignInButton ?? null
}

/**
 * 구글 로그인 창을 띄우고 서버(`POST /auth/google`)에 보낼 본문을 만든다.
 *
 * - 시도할 때마다 새 nonce 를 만들어 configure 를 다시 부른다(nonce 는 signIn 류 함수가 아니라 configure 로 넘긴다).
 * - signIn() 이 아니라 presentExplicitSignIn() 을 쓴다. signIn() 은 '조용한 복원'이라 iOS 에서는
 *   restorePreviousSignIn 으로 이전 로그인의 ID 토큰을 그대로 돌려줘 이번 nonce 가 들어가지 않고(서버 검증 401),
 *   처음 쓰는 사용자는 iOS·Android 모두 noSavedCredentialFound 를 받는다. presentExplicitSignIn() 은 매번
 *   대화형 로그인(Android: 'Google 로 로그인' 버튼 흐름, iOS: signIn(withPresenting:))으로 이번 nonce 를 넣은 새 토큰을 받는다.
 * - 취소하면 {@link GoogleSignInCanceledError} 를 던진다(라이브러리는 취소를 { type: 'cancelled' } 로 돌려준다).
 * - hostedDomain 은 학교 인증만 넘긴다(로그인은 인자 없이 부른다). iOS 는 구글 로그인 페이지에 힌트로 가고,
 *   Android 의 이 흐름은 계정 목록을 거르지 않고 고른 뒤 토큰의 hd 가 다르면 던진다.
 */
export async function requestGoogleSignIn({ hostedDomain }: { hostedDomain?: string } = {}): Promise<GoogleLoginRequestBody> {
  const pkg = getPackage()
  if (!pkg) throw new Error('이 기기에서는 구글 로그인을 쓸 수 없어요.')
  const nonce = createGoogleNonce()
  // iosClientId 는 iOS 에서만 넘긴다(Android 는 쓰지 않음). 없으면 키를 빼 undefined 로 간다.
  const ios = Platform.OS === 'ios' ? iosClientId() : undefined
  pkg.GoogleOneTapSignIn.configure(buildGoogleConfigureParams(GOOGLE_WEB_CLIENT_ID, ios, nonce.hashed, hostedDomain))
  // Android: Play 서비스가 없거나 오래됐으면 구글의 업데이트 안내를 띄우고 throw 한다. iOS 는 바로 통과.
  await pkg.GoogleOneTapSignIn.checkPlayServices(true)
  const response = await pkg.GoogleOneTapSignIn.presentExplicitSignIn()
  return buildGoogleLoginRequest(response, nonce.raw)
}

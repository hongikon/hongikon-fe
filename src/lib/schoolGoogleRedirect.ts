import { Platform } from 'react-native'
import { GOOGLE_WEB_CLIENT_ID } from '../constants/googleAuth'
import { createAppleNonce } from './appleNonce'
import { buildSchoolGoogleAuthUrl, parseSchoolGoogleCallback, SCHOOL_GOOGLE_CALLBACK_PATH } from './schoolGoogleRedirectFlow'

/**
 * 웹 학교 Google 인증의 '이동 방식'(순수 부분은 schoolGoogleRedirectFlow.ts). 크롬처럼 FedCM 이 되는 브라우저는 Google 버튼을 그대로 쓰고,
 * 사파리 등은 Google 인증 페이지로 갔다가 돌아온다. 돌아오면 앱이 새로 로드되므로 흐름은 sessionStorage 로 이어 간다.
 *
 * 1) startSchoolGoogleRedirect: nonce·state·돌아올 주소를 적어 두고 Google 로 이동.
 * 2) takeSchoolGoogleCallback(App.tsx 모듈 로드 때): 콜백 주소면 결과를 꺼내 '결과 대기'로 남기고 주소를 원래 화면으로 돌린다.
 * 3) claimSchoolGoogleResume(인증 창): 대기 중인 결과를 한 번만 가져가 창을 열고 서버에 보낸다.
 *
 * Google 콘솔 웹 클라이언트의 '승인된 리디렉션 URI' 에 `<사이트 주소>/auth/google/callback` 이 등록돼 있어야 한다
 * (운영 https://hongikon.com, 로컬 개발 http://localhost:8081).
 */
const PENDING_KEY = 'hongikon_school_google_pending'
const RESULT_KEY = 'hongikon_school_google_result'
/** Google 페이지에 오래 머물다 돌아온 값은 쓰지 않는다. */
const MAX_AGE_MS = 10 * 60 * 1000
const HOSTED_DOMAIN = 'g.hongik.ac.kr'

interface Pending {
  nonce: string
  state: string
  returnTo: string
  at: number
}

export type SchoolGoogleResume = { kind: 'ok'; idToken: string; nonce: string } | { kind: 'error'; message: string }

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null
  }
}

/** FedCM(브라우저 자체 계정 선택창)을 쓸 수 있는 브라우저인지 — 크롬 계열. 아니면 이동 방식을 쓴다. */
export function isFedcmSupported(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' && 'IdentityCredential' in window
}

/** Google 인증 페이지로 이동한다. 돌아오면 인증 창이 자동으로 열려 이어서 확인한다. */
export function startSchoolGoogleRedirect(): void {
  const s = store()
  if (!s) return
  const nonce = createAppleNonce()
  const state = createAppleNonce().raw
  const returnTo = `${window.location.pathname}${window.location.search}`
  const pending: Pending = { nonce: nonce.raw, state, returnTo, at: Date.now() }
  s.setItem(PENDING_KEY, JSON.stringify(pending))
  window.location.assign(
    buildSchoolGoogleAuthUrl({
      clientId: GOOGLE_WEB_CLIENT_ID,
      redirectUri: `${window.location.origin}${SCHOOL_GOOGLE_CALLBACK_PATH}`,
      hashedNonce: nonce.hashed,
      state,
      hostedDomain: HOSTED_DOMAIN,
    }),
  )
}

/** 앱 시작 때 한 번(웹만). Google 에서 막 돌아왔으면 결과를 '대기'로 남기고 주소창을 원래 화면으로 돌린다. */
export function takeSchoolGoogleCallback(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return
  if (window.location.pathname.replace(/\/+$/, '') !== SCHOOL_GOOGLE_CALLBACK_PATH) return
  const hash = window.location.hash
  const s = store()
  let pending: Pending | null = null
  try {
    pending = JSON.parse(s?.getItem(PENDING_KEY) ?? 'null') as Pending | null
  } catch {
    pending = null
  }
  s?.removeItem(PENDING_KEY)
  // 돌아갈 곳은 우리 사이트 안의 경로만(다른 사이트로 보내지 않는다).
  const returnTo = pending && /^\/(?!\/)/.test(pending.returnTo) ? pending.returnTo : '/'
  window.history.replaceState(null, '', returnTo)

  const fresh = pending && Date.now() - pending.at <= MAX_AGE_MS ? pending : null
  const parsed = parseSchoolGoogleCallback(hash, fresh?.state ?? null)
  if (parsed.kind === 'canceled') return
  const result: SchoolGoogleResume =
    parsed.kind === 'ok' && fresh ? { kind: 'ok', idToken: parsed.idToken, nonce: fresh.nonce } : { kind: 'error', message: parsed.kind === 'error' ? parsed.message : '다시 시도해 주세요.' }
  try {
    s?.setItem(RESULT_KEY, JSON.stringify(result))
  } catch {
    // 저장하지 못하면 이어서 확인할 수 없으니 사용자가 다시 누른다.
  }
}

/** 대기 중인 결과를 한 번만 가져간다(여러 인증 창이 떠 있어도 하나만 이어받는다). 없으면 null. */
export function claimSchoolGoogleResume(): SchoolGoogleResume | null {
  const s = store()
  if (!s) return null
  try {
    const raw = s.getItem(RESULT_KEY)
    if (!raw) return null
    s.removeItem(RESULT_KEY)
    return JSON.parse(raw) as SchoolGoogleResume
  } catch {
    return null
  }
}

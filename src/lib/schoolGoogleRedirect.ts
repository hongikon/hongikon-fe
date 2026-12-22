import { Platform } from 'react-native'
import { GOOGLE_WEB_CLIENT_ID } from '../constants/googleAuth'
import { createAppleNonce } from './appleNonce'
import {
  buildSchoolGoogleAuthUrl,
  isPopupCallbackHash,
  parseSchoolGoogleCallback,
  POPUP_STATE_PREFIX,
  SCHOOL_GOOGLE_CALLBACK_PATH,
} from './schoolGoogleRedirectFlow'

/**
 * 웹 학교 Google 인증(순수 부분은 schoolGoogleRedirectFlow.ts). 모든 브라우저에서 우리가 직접 연 작은 창(팝업)으로 한다.
 * Google 버튼(GSI)의 팝업은 결과를 못 넘기고 흰 화면에서 멈추는 일이 있어 쓰지 않는다.
 *
 * 1) startSchoolGoogleSignIn: nonce·state·돌아올 주소를 적어 두고 Google 인증 페이지를 팝업으로 연다.
 * 2) 팝업이 콜백 주소로 돌아오면 takeSchoolGoogleCallback 이 결과를 BroadcastChannel 로 원래 창에 넘기고 닫는다.
 * 3) 팝업이 막혔거나 원래 창이 답하지 않으면 그 창이 직접 이어 간다(이동 방식): 결과를 '대기'로 남기고 주소를 원래 화면으로
 *    돌린 뒤, claimSchoolGoogleResume(인증 창)이 한 번만 가져가 서버에 보낸다.
 *
 * Google 콘솔 웹 클라이언트의 '승인된 리디렉션 URI' 에 `<사이트 주소>/auth/google/callback` 이 등록돼 있어야 한다
 * (운영 https://hongikon.com, 로컬 개발 http://localhost:8081).
 */
const PENDING_KEY = 'hongikon_school_google_pending'
const RESULT_KEY = 'hongikon_school_google_result'
const CHANNEL = 'hongikon_school_google'
/** 원래 창의 답을 기다리는 시간. 지나면 팝업이 직접 이어 간다. */
const ACK_TIMEOUT_MS = 1500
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

/** 팝업을 연 창이 결과를 기다리는 곳. 새로 누르면 앞의 것은 버린다. */
let listening: BroadcastChannel | null = null

function stopListening(): void {
  listening?.close()
  listening = null
}

/**
 * Google 로그인 팝업을 연다. 결과는 onResult 로 온다. 팝업이 막히면 이 창이 Google 로 이동하고,
 * 돌아오면 인증 창이 자동으로 열려 이어서 확인한다. 사용자가 팝업을 그냥 닫으면 아무 일도 없다.
 */
export function startSchoolGoogleSignIn(onResult: (result: SchoolGoogleResume) => void): void {
  const s = store()
  if (!s) return
  stopListening()
  const nonce = createAppleNonce()
  const usePopup = typeof BroadcastChannel !== 'undefined'
  const state = `${usePopup ? POPUP_STATE_PREFIX : ''}${createAppleNonce().raw}`
  const returnTo = `${window.location.pathname}${window.location.search}`
  const pending: Pending = { nonce: nonce.raw, state, returnTo, at: Date.now() }
  // 팝업은 열릴 때 sessionStorage 를 복사해 가므로 열기 전에 적는다(원래 창이 답하지 않을 때 팝업이 이어 간다).
  s.setItem(PENDING_KEY, JSON.stringify(pending))
  const url = buildSchoolGoogleAuthUrl({
    clientId: GOOGLE_WEB_CLIENT_ID,
    redirectUri: `${window.location.origin}${SCHOOL_GOOGLE_CALLBACK_PATH}`,
    hashedNonce: nonce.hashed,
    state,
    hostedDomain: HOSTED_DOMAIN,
  })
  if (usePopup) {
    const channel = new BroadcastChannel(CHANNEL)
    channel.onmessage = ({ data }: MessageEvent<{ hash?: string }>) => {
      if (typeof data?.hash !== 'string') return
      if (new URLSearchParams(data.hash.replace(/^#/, '')).get('state') !== state) return
      channel.postMessage({ ack: state })
      stopListening()
      s.removeItem(PENDING_KEY)
      const result = toResult(data.hash, pending)
      if (result) onResult(result)
    }
    listening = channel
    const width = 480
    const height = 640
    const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2)
    const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2)
    const popup = window.open(url, 'hongikon_school_google', `popup,width=${width},height=${height},left=${left},top=${top}`)
    if (popup) return
    stopListening()
  }
  window.location.assign(url)
}

/** 콜백 주소의 #조각을 결과로. 사용자가 취소했으면 null. 오래됐거나 state 가 다르면 오류. */
function toResult(hash: string, pending: Pending | null): SchoolGoogleResume | null {
  const fresh = pending && Date.now() - pending.at <= MAX_AGE_MS ? pending : null
  const parsed = parseSchoolGoogleCallback(hash, fresh?.state ?? null)
  if (parsed.kind === 'canceled') return null
  if (parsed.kind === 'ok' && fresh) return { kind: 'ok', idToken: parsed.idToken, nonce: fresh.nonce }
  return { kind: 'error', message: parsed.kind === 'error' ? parsed.message : '다시 시도해 주세요.' }
}

/**
 * 앱 시작 때 한 번(웹만). Google 에서 돌아온 팝업이면 결과를 원래 창에 넘기고 true 를 돌려준다 —
 * 그 창에서는 앱을 그리지 않는다(팝업에서 로그인 토큰을 갱신하면 원래 창의 로그인이 풀릴 수 있다).
 * 이동 방식으로 돌아왔으면 결과를 '대기'로 남기고 주소창을 원래 화면으로 돌린 뒤 false.
 */
export function takeSchoolGoogleCallback(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false
  if (window.location.pathname.replace(/\/+$/, '') !== SCHOOL_GOOGLE_CALLBACK_PATH) return false
  const hash = window.location.hash
  if (isPopupCallbackHash(hash) && typeof BroadcastChannel !== 'undefined') {
    handToOpener(hash)
    return true
  }
  keepForResume(hash)
  return false
}

function handToOpener(hash: string): void {
  const state = new URLSearchParams(hash.replace(/^#/, '')).get('state')
  const channel = new BroadcastChannel(CHANNEL)
  const timer = window.setTimeout(() => {
    // 원래 창이 없다(닫혔거나 새로고침). 이 창이 이어 간다.
    channel.close()
    keepForResume(hash)
    window.location.reload()
  }, ACK_TIMEOUT_MS)
  channel.onmessage = ({ data }: MessageEvent<{ ack?: string }>) => {
    if (data?.ack !== state) return
    window.clearTimeout(timer)
    channel.close()
    store()?.removeItem(PENDING_KEY)
    window.close()
    // 브라우저가 창 닫기를 막으면 안내만 남긴다.
    document.body.textContent = '확인했어요. 이 창을 닫아 주세요.'
  }
  channel.postMessage({ hash })
}

function keepForResume(hash: string): void {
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

  const result = toResult(hash, pending)
  if (!result) return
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

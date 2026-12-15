import { useCallback, useEffect, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFocusEffect } from '@react-navigation/native'
import { getAskConsent, getAskStatus, saveAskConsent, type AskStatus } from '../../apis/ask'
import { isConsented } from '../../utils/ask/consentState'

/**
 * 처음 쓸 때 받는 동의(국외 이전·대화 기록). 동의는 계정(서버)에 판과 함께 남기고, 기기에도 한 벌 둔다 —
 * 폰을 바꾸거나 앱을 다시 깔아도 다시 묻지 않는다. 판은 문구가 새 목적·새 수신처를 더할 때만 올린다(다듬기만 하면 올리지 않는다).
 */
// v2(12-22 시행 처리방침): 조회 범위, 운영진 AI 도구 분석, 운영진 문의와의 연결을 더해 다시 묻는다.
const CONSENT_KEY = 'ask.consent.v2'
export const ASK_CONSENT_VERSION = 'v2'

/** 물어보기 첫 사용 동의. null 이면 아직 읽는 중. accept 는 기기와 서버에 저장한다(저장 실패는 무시 — 다음에 다시 묻는다). */
export function useAskConsent(loggedIn: boolean, accessToken: string | null) {
  const [consented, setConsented] = useState<boolean | null>(null)
  // 토큰은 재발급으로 바뀌지만 그때마다 다시 읽으면 화면이 깜빡이니, 로그인 상태가 바뀔 때만 읽고 토큰은 ref 로 쓴다.
  const tokenRef = useRef(accessToken)
  tokenRef.current = accessToken
  useEffect(() => {
    let cancelled = false
    setConsented(null)
    ;(async () => {
      const localConsented = await AsyncStorage.getItem(CONSENT_KEY).then((value) => value === 'yes', () => false)
      let serverVersion: string | null | undefined
      let serverReachable = false
      if (loggedIn && tokenRef.current) {
        try {
          serverVersion = (await getAskConsent(tokenRef.current)).version
          serverReachable = true
        } catch {
          // 오프라인이거나 아직 이 기능이 없는 서버 — 기기에 있는 동의만 본다.
        }
      }
      if (!cancelled) setConsented(isConsented({ serverVersion, serverReachable, localConsented, current: ASK_CONSENT_VERSION }))
    })()
    return () => {
      cancelled = true
    }
  }, [loggedIn])
  const accept = () => {
    setConsented(true)
    AsyncStorage.setItem(CONSENT_KEY, 'yes').catch(() => {})
    if (tokenRef.current) saveAskConsent(tokenRef.current, ASK_CONSENT_VERSION).catch(() => {})
  }
  return { consented, accept }
}

/**
 * 물어보기 서버 스위치·오늘 한도(ask.public.enabled · soldOut). 탭에 들어올 때마다, 그리고 한 번 물은 뒤(refresh) 다시 받는다.
 * 앞 요청은 끊는다. 실패하면 앞 값을 그대로 둔다.
 */
export function useAskStatus(loggedIn: boolean, accessToken: string | null) {
  const [askStatus, setAskStatus] = useState<AskStatus | null>(null)
  const statusAbort = useRef<AbortController | null>(null)

  const refreshStatus = useCallback(() => {
    statusAbort.current?.abort()
    const abort = new AbortController()
    statusAbort.current = abort
    getAskStatus(loggedIn ? accessToken : null, abort.signal)
      .then((next) => {
        if (!abort.signal.aborted) setAskStatus(next)
      })
      .catch(() => {})
  }, [loggedIn, accessToken])

  useFocusEffect(
    useCallback(() => {
      refreshStatus()
      return () => statusAbort.current?.abort()
    }, [refreshStatus]),
  )

  return { askStatus, refreshStatus }
}

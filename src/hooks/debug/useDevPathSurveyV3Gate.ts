import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchOverview, logout, subscribeAdminAuth } from '../../admin/api'
import { getTokens } from '../../admin/session'
import { getErrorMessage } from '../../apis/client'
import { skipsKey } from '../../utils/debug/devPathGate'
import { useNoIndexTitle } from './useNoIndexTitle'

export type SurveyGatePhase = 'checking' | 'signedOut' | 'forbidden' | 'error' | 'ready'

/**
 * 경로망 조사 v3 의 입장 확인. 관리자 콘솔(/admin)과 같은 로그인(이 탭의 토큰)을 쓰고, ADMIN 인지는 서버에 물어본다.
 * 화면을 연 뒤 로그인이 끝나면 화면은 그대로 두고 알리기만 한다 — 되돌리기 기록과 하던 작업이 날아가지 않게.
 */
export function useDevPathSurveyV3Gate() {
  useNoIndexTitle('경로망 조사')
  const [phase, setPhase] = useState<SurveyGatePhase>('checking')
  const [signedIn, setSignedIn] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const openedRef = useRef(false)

  const open = (withLogin: boolean) => {
    openedRef.current = true
    setSignedIn(withLogin)
    setPhase('ready')
  }

  const check = useCallback(async () => {
    if (!getTokens()) {
      // 이 컴퓨터의 개발 서버에서는 로그인 없이도 화면을 볼 수 있다. 서버 기능은 꺼진다.
      if (skipsKey()) open(false)
      else setPhase('signedOut')
      return
    }
    setPhase('checking')
    try {
      await fetchOverview()
      open(true)
    } catch (error) {
      const status = (error as { status?: number } | null)?.status
      // 401·403 은 아래 구독이 화면을 정한다.
      if (status === 401 || status === 403) return
      setMessage(getErrorMessage(error, '관리자 계정인지 확인하지 못했어요.'))
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeAdminAuth((event) => {
      setSignedIn(false)
      setMessage(event === 'forbidden' ? '이 계정에는 관리자 권한이 없어요.' : '로그인이 만료됐어요. 다시 로그인해 주세요.')
      if (!openedRef.current) setPhase(event === 'forbidden' ? 'forbidden' : 'signedOut')
    })
    void check()
    return unsubscribe
  }, [check])

  const handleLogout = async () => {
    await logout()
    openedRef.current = false
    setSignedIn(false)
    setMessage(null)
    setPhase('signedOut')
  }

  return { phase, signedIn, message, check, handleLogout }
}

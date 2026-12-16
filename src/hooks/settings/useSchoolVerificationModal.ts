import { useEffect, useRef, useState } from 'react'
import * as haptics from '../../lib/haptics'
import { useAuth } from '../../contexts/AuthContext'
import { getErrorMessage } from '../../apis/client'
import { schoolVerificationErrorMessage, verifySchoolWithGoogle } from '../../apis/schoolVerification'
import { schoolGoogleErrorMessage } from '../../utils/settings/schoolGoogle'
import type { SchoolVerificationModalProps } from '../../components/settings/SchoolVerificationModal'

/** SchoolVerificationModal 의 상태·효과·핸들러. 화면 파일은 이 훅을 불러 그리기만 한다. */
export function useSchoolVerificationModal({ visible, onVerified }: Pick<SchoolVerificationModalProps, 'visible' | 'onVerified'>) {
  const { accessToken } = useAuth()
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  /** 창을 닫으면 올려, 늦게 끝난 요청 결과가 다음에 연 빈 창을 건드리지 못하게 한다. */
  const requestGenRef = useRef(0)

  useEffect(() => {
    if (!visible) {
      requestGenRef.current += 1
      setDone(false)
      setBusy(false)
      setError(null)
      setVerifiedEmail(null)
    }
  }, [visible])

  const verifyGoogle = async (idToken: string, nonce: string) => {
    if (busy || !accessToken) return
    const generation = ++requestGenRef.current
    const isStale = () => generation !== requestGenRef.current
    setBusy(true)
    setError(null)
    try {
      const status = await verifySchoolWithGoogle(idToken, nonce, accessToken)
      if (isStale()) return
      setVerifiedEmail(status.email)
      setDone(true)
      haptics.success()
      onVerified(status)
    } catch (e) {
      // 다시 시도는 Google 버튼을 다시 누르면 된다.
      if (!isStale()) setError(schoolVerificationErrorMessage(e) ?? getErrorMessage(e, '학교 계정을 확인하지 못했어요.'))
    } finally {
      if (!isStale()) setBusy(false)
    }
  }

  /** 구글 창에서 난 오류(앱만). 서버까지 가지 못했다. */
  const failGoogle = (e: unknown) => setError(schoolGoogleErrorMessage(e))

  return { done, busy, error, verifiedEmail, verifyGoogle, failGoogle }
}

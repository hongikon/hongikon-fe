import { useEffect, useRef, useState } from 'react'
import * as haptics from '../../lib/haptics'
import { useAuth } from '../../contexts/AuthContext'
import { getErrorMessage, isNetworkError, isRetryableError } from '../../apis/client'
import {
  confirmSchoolVerification,
  schoolVerificationErrorMessage,
  sendSchoolVerificationCode,
  SCHOOL_CODE_LENGTH,
  SCHOOL_CODE_RESEND_SECONDS,
  SCHOOL_EMAIL_DOMAINS,
  type SchoolEmailDomain,
} from '../../apis/schoolVerification'
import type { SchoolVerificationModalProps } from '../../components/settings/SchoolVerificationModal'
import { splitSchoolEmail } from '../../utils/settings/schoolEmail'

type Step = 'email' | 'code' | 'done'

interface SubmitError {
  message: string
  network: boolean
  retryable: boolean
}

/** SchoolVerificationModal 의 상태·효과·핸들러. 화면 파일은 이 훅을 불러 그리기만 한다. */
export function useSchoolVerificationModal({ visible, onVerified }: Pick<SchoolVerificationModalProps, 'visible' | 'onVerified'>) {
  const { accessToken } = useAuth()
  const [step, setStep] = useState<Step>('email')
  const [localPart, setLocalPart] = useState('')
  const [domain, setDomain] = useState<SchoolEmailDomain>(SCHOOL_EMAIL_DOMAINS[0])
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [validation, setValidation] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<SubmitError | null>(null)
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  /** 다시 받기까지 남은 초. 0 이면 누를 수 있다. */
  const [resendIn, setResendIn] = useState(0)
  /** 창을 닫으면 올려, 늦게 끝난 요청 결과가 다음에 연 빈 창을 건드리지 못하게 한다. */
  const requestGenRef = useRef(0)

  useEffect(() => {
    if (!visible) {
      requestGenRef.current += 1
      setStep('email')
      setLocalPart('')
      setDomain(SCHOOL_EMAIL_DOMAINS[0])
      setSentTo(null)
      setCode('')
      setBusy(false)
      setValidation(null)
      setSubmitError(null)
      setVerifiedEmail(null)
      setResendIn(0)
    }
  }, [visible])

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const toSubmitError = (error: unknown, fallback: string): SubmitError => ({
    message: schoolVerificationErrorMessage(error) ?? getErrorMessage(error, fallback),
    network: isNetworkError(error),
    retryable: isRetryableError(error),
  })

  /** 코드 보내기(처음·다시 받기 모두). 다시 받기는 이미 보낸 주소로 보낸다. */
  const sendCode = async (resend = false) => {
    if (busy || !accessToken) return
    let email = sentTo
    if (!resend || !email) {
      const parsed = splitSchoolEmail(localPart, domain)
      if (typeof parsed === 'string') {
        setValidation(parsed)
        return
      }
      setDomain(parsed.domain)
      email = `${parsed.local}@${parsed.domain}`
    }
    setValidation(null)
    const generation = ++requestGenRef.current
    const isStale = () => generation !== requestGenRef.current
    setBusy(true)
    setSubmitError(null)
    try {
      await sendSchoolVerificationCode(email, accessToken)
      if (isStale()) return
      setSentTo(email)
      setCode('')
      setStep('code')
      setResendIn(SCHOOL_CODE_RESEND_SECONDS)
    } catch (error) {
      if (isStale()) return
      setSubmitError(toSubmitError(error, '코드를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.'))
    } finally {
      if (!isStale()) setBusy(false)
    }
  }

  const confirm = async () => {
    if (busy || !accessToken) return
    const value = code.trim()
    if (!new RegExp(`^\\d{${SCHOOL_CODE_LENGTH}}$`).test(value)) {
      setValidation(`메일로 받은 ${SCHOOL_CODE_LENGTH}자리 숫자를 입력해 주세요.`)
      return
    }
    setValidation(null)
    const generation = ++requestGenRef.current
    const isStale = () => generation !== requestGenRef.current
    setBusy(true)
    setSubmitError(null)
    try {
      const status = await confirmSchoolVerification(value, accessToken)
      if (isStale()) return
      setVerifiedEmail(status.email)
      setStep('done')
      haptics.success()
      onVerified(status)
    } catch (error) {
      if (isStale()) return
      setSubmitError(toSubmitError(error, '확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'))
    } finally {
      if (!isStale()) setBusy(false)
    }
  }

  /** 주소를 잘못 적었을 때 첫 단계로. 이미 보낸 코드는 새로 받으면 무효가 된다. */
  const changeEmail = () => {
    requestGenRef.current += 1
    setBusy(false)
    setStep('email')
    setCode('')
    setValidation(null)
    setSubmitError(null)
  }

  return {
    step,
    localPart,
    setLocalPart,
    domain,
    setDomain,
    sentTo,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, '').slice(0, SCHOOL_CODE_LENGTH)),
    busy,
    validation,
    submitError,
    verifiedEmail,
    resendIn,
    sendCode,
    confirm,
    changeEmail,
  }
}

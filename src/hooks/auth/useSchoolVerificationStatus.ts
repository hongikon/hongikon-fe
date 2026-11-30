import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getSchoolVerification,
  isSchoolVerificationApiKnownMissing,
  type SchoolVerificationStatus,
} from '../../apis/schoolVerification'
import { useApiResource } from '../query/useApiResource'
import { getUserIdFromToken } from '../../lib/jwt'

/**
 * 내 학교 메일 인증 상태(커뮤니티 1단계). 설정 > 계정 줄과 학생 전용 게시판 입구(StudentOnlyGate)가 같이 쓴다.
 * 게스트면 부르지 않는다. 서버 배포 전(API 없음)이면 apiMissing.
 * 토큰은 ref 로 읽는다 — deps 에 넣으면 재발급마다 다시 부른다(useSettingsAccount 의 회원 번호와 같은 이유).
 */
export function useSchoolVerificationStatus() {
  const { status: authStatus, accessToken } = useAuth()
  const isGuest = authStatus !== 'authenticated'
  const memberId = useMemo(() => getUserIdFromToken(accessToken), [accessToken])
  const accessTokenRef = useRef(accessToken)
  accessTokenRef.current = accessToken

  const resource = useApiResource<SchoolVerificationStatus>(
    (signal) => getSchoolVerification(accessTokenRef.current as string, signal),
    [isGuest, memberId],
    { enabled: !isGuest && !!accessToken && !isSchoolVerificationApiKnownMissing(), refetchOnForeground: false },
  )
  // 인증 직후 응답을 바로 보여 주고, 다음 조회 결과가 오면 그걸 따른다(닉네임 저장과 같은 방식).
  const [saved, setSaved] = useState<SchoolVerificationStatus | null>(null)
  useEffect(() => setSaved(null), [resource.data, memberId])

  return {
    isGuest,
    status: isGuest ? null : (saved ?? resource.data ?? null),
    loading: resource.loading,
    error: resource.error,
    retry: resource.retry,
    apiMissing: isSchoolVerificationApiKnownMissing(),
    setVerified: setSaved,
  }
}

import { ApiError, apiRequest } from './client'

/** `GET /users/me/school-verification` (hongikon-be `SchoolVerificationController`). */
export interface SchoolVerificationStatus {
  verified: boolean
  /** 인증한 메일의 가린 주소(예: `ab***@g.hongik.ac.kr`). 인증 전이면 null. */
  email: string | null
  /** 서버 시각(UTC, 존 없음). 인증 전이면 null. */
  verifiedAt: string | null
}

/**
 * 서버에 학교 인증 API 가 아직 없는지(배포 전). 닉네임 API 와 같은 기준이다(`isNicknameApiMissing`).
 * 한 번 판정되면 앱을 다시 켤 때까지 부르지 않는다 — 운영 서버는 없는 경로에 401 을 줘 부를 때마다 재발급이 일어난다.
 */
let apiMissing = false

export function isSchoolVerificationApiKnownMissing(): boolean {
  return apiMissing
}

export async function getSchoolVerification(accessToken: string, signal?: AbortSignal): Promise<SchoolVerificationStatus> {
  try {
    return await apiRequest<SchoolVerificationStatus>('/users/me/school-verification', { accessToken, signal })
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 405 || (error.status === 401 && error.afterTokenRefresh === true))
    ) {
      apiMissing = true
    }
    throw error
  }
}

/** 학교 Google 계정 ID 토큰으로 바로 인증(코드 없음). nonce 는 해시 전 값. */
export function verifySchoolWithGoogle(idToken: string, nonce: string, accessToken: string): Promise<SchoolVerificationStatus> {
  return apiRequest<SchoolVerificationStatus>('/users/me/school-verification/google', {
    method: 'POST',
    body: { idToken, nonce },
    accessToken,
    retries: 0,
  })
}

/** 실패를 화면 문구로. 400·409 는 서버 문구(학교 계정 아님, 이미 인증)를 그대로 쓰고, 503 은 준비 중. 그 밖은 null — 호출부 기본 문구. */
export function schoolVerificationErrorMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null
  if (error.serverMessage && (error.status === 400 || error.status === 409)) return error.serverMessage
  if (error.status === 503) return '지금은 학교 인증을 할 수 없어요. 잠시 뒤 다시 시도해 주세요.'
  return null
}

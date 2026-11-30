import { ApiError, apiRequest } from './client'

/** `GET /users/me/school-verification` (hongikon-be `SchoolVerificationController`). */
export interface SchoolVerificationStatus {
  verified: boolean
  /** 인증한 메일의 가린 주소(예: `ab***@g.hongik.ac.kr`). 인증 전이면 null. */
  email: string | null
  /** 서버 시각(UTC, 존 없음). 인증 전이면 null. */
  verifiedAt: string | null
}

/** 인증할 수 있는 학교 메일 도메인. 서버 `SchoolEmails.DOMAINS` 와 같다. 첫 번째가 기본(학교 Gmail). */
export const SCHOOL_EMAIL_DOMAINS = ['g.hongik.ac.kr', 'mail.hongik.ac.kr'] as const
export type SchoolEmailDomain = (typeof SCHOOL_EMAIL_DOMAINS)[number]

/** 받은 코드 자릿수와 다시 받기 간격. 서버 `SchoolVerificationCodes` 와 같다. */
export const SCHOOL_CODE_LENGTH = 6
export const SCHOOL_CODE_RESEND_SECONDS = 60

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

/** 코드 메일 보내기. 한도(429)·발송 실패(503)는 다시 보내도 같거나 사용자가 기다려야 해서 자동 재시도하지 않는다. */
export function sendSchoolVerificationCode(email: string, accessToken: string): Promise<void> {
  return apiRequest<void>('/users/me/school-verification/code', {
    method: 'POST',
    body: { email },
    accessToken,
    retries: 0,
  })
}

/** 받은 코드 확인. 틀린 횟수를 서버가 세므로 자동 재시도하지 않는다. */
export function confirmSchoolVerification(code: string, accessToken: string): Promise<SchoolVerificationStatus> {
  return apiRequest<SchoolVerificationStatus>('/users/me/school-verification', {
    method: 'POST',
    body: { code },
    accessToken,
    retries: 0,
  })
}

/**
 * 실패를 화면 문구로. 400·409·429 는 서버 문구(주소 규칙, 남은 횟수, 한도)를 그대로 쓰고,
 * 503(메일 발송 준비 전·실패)은 client 가 본문을 넘기지 않아 여기서 고른다. 그 밖(네트워크 등)은 null — 호출부 기본 문구.
 */
export function schoolVerificationErrorMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null
  if (error.serverMessage && (error.status === 400 || error.status === 409 || error.status === 429)) {
    return error.serverMessage
  }
  if (error.status === 503) return '지금은 인증 메일을 보낼 수 없어요. 잠시 뒤 다시 시도해 주세요.'
  return null
}

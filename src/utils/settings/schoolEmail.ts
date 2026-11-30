import { SCHOOL_EMAIL_DOMAINS, type SchoolEmailDomain } from '../../apis/schoolVerification'

/**
 * 아이디 칸에 주소 전체를 붙여 넣어도 받는다: 학교 도메인이면 도메인 칩도 그쪽으로 바꾼다.
 * 서버(`SchoolEmails`)가 최종 검사하고, 여기서는 흔한 실수만 먼저 알린다.
 */
export function splitSchoolEmail(input: string, domain: SchoolEmailDomain): { local: string; domain: SchoolEmailDomain } | string {
  const value = input.trim().toLowerCase()
  const at = value.lastIndexOf('@')
  let local = value
  let pickedDomain = domain
  if (at >= 0) {
    const typedDomain = value.slice(at + 1)
    if (!(SCHOOL_EMAIL_DOMAINS as readonly string[]).includes(typedDomain)) {
      return '홍익대 학교 메일(@g.hongik.ac.kr 또는 @mail.hongik.ac.kr)만 인증할 수 있어요.'
    }
    local = value.slice(0, at)
    pickedDomain = typedDomain as SchoolEmailDomain
  }
  if (!local) return '학교 메일 아이디를 입력해 주세요.'
  if (local.includes('+')) return "'+'가 들어간 별칭 주소는 쓸 수 없어요. 원래 학교 메일 아이디를 입력해 주세요."
  if (!/^[a-z0-9._-]{1,64}$/.test(local) || local.startsWith('.') || local.endsWith('.')) {
    return '메일 아이디는 영문·숫자와 . _ - 만 쓸 수 있어요.'
  }
  return { local, domain: pickedDomain }
}

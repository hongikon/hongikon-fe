/**
 * 아직 일반 사용자에게 열지 않은 기능의 스위치. 켤 때 true 로 바꾼다.
 *
 * - 구글 로그인: 로그인 화면의 '구글로 시작하기' 버튼. 서버·약관·처리방침이 준비되면 켠다.
 * - 커뮤니티(학생 게시판): 값이 아니라 조건 — 지금은 관리자 계정에만 보인다(TabNavigator·SettingsScreen 의 isAdmin).
 */
export const GOOGLE_LOGIN_ENABLED = false

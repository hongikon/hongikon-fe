import { useEffect, useRef } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

/**
 * 개발 전용(__DEV__) 관리 탭 목업 스위치와 테스트 훅. 운영·테스트(preview) 빌드에서는 __DEV__ 가 false 라
 * `ADMIN_DEV_MOCK` 이 항상 false 이고, 아래 훅들은 아무것도 하지 않는다(번들러가 분기째 걷어낸다).
 *
 * 켜는 법: `EXPO_PUBLIC_ADMIN_MOCK=1 npx expo start` (네이티브·웹 공통)
 * - 앱을 켜면 가짜 로그인 세션(메모리에만, 기기에 저장하지 않음)으로 시작하고, 관리자 API 는 `mock.ts` 로 돈다.
 *   그래서 관리자 계정·서버 없이 하단 "관리" 탭이 보인다.
 * - 시뮬레이터에서 손으로 누르지 않고 상태를 바꾸는 딥링크(`DevAdminMockBridge`). 테스트 빌드가 같이 깔려 있으면
 *   `hongikon://` 이 그쪽으로 갈 수 있으니 `com.hongikon.app.dev://dev-admin?...` 를 쓴다(`xcrun simctl openurl booted ...`):
 *   `hongikon://dev-admin?session=in|out`        가짜 로그인 / 실제 logout() 으로 로그아웃
 *   `hongikon://dev-admin?admin=on|forbidden`     목업 응답을 관리자(200) / 권한 없음(403)으로 바꾸고 다시 묻기
 *   `hongikon://dev-admin?tab=Admin|Map|News|Settings`  하단 탭 이동
 *   `hongikon://dev-admin?section=reports`        관리 탭 안의 섹션 이동(dashboard|reports|feedback|users|tools)
 *   `hongikon://dev-admin?open=reject&id=31`      관리 탭 → 제보 검토에서 #31 반려 사유 입력 열기(자동 포커스)
 *   `hongikon://dev-admin?open=photo&id=31`       제보 #31 사진 썸네일을 누른 것처럼 원본 열기
 *   `hongikon://dev-admin?open=suspend&id=7`      관리 탭 → 회원에서 #7 검색 후 정지 사유 입력 열기(자동 포커스)
 *   딥링크 대신 `EXPO_PUBLIC_ADMIN_MOCK_COMMAND_URL` 을 주면 그 주소를 1초마다 읽어 줄마다 같은 쿼리로 처리한다.
 *   웹에서는 같은 쿼리를 `globalThis.__hongikonDevAdmin('session=out')` 처럼 넘긴다.
 *
 * 주의: 가짜 토큰은 앱의 일반 API 요청에도 붙는다. `EXPO_PUBLIC_API_BASE_URL` 을 비워 두고(서버 없이) 쓴다.
 */
export const ADMIN_DEV_MOCK: boolean = __DEV__ && process.env.EXPO_PUBLIC_ADMIN_MOCK === '1'

/** 가짜 세션의 액세스 토큰. 서버가 받아 줄 리 없는 값이다. */
export const DEV_MOCK_ACCESS_TOKEN = 'dev-admin-mock-token'

/**
 * 가짜 세션으로 시작하기 전에 첫 실행 안내 창(제휴 정보 안내)을 본 것으로 적어 둔다 — 시뮬레이터에서 누를 수 없어
 * 관리 탭을 가린다. `PartnerNoticeModal` 의 저장 키와 같아야 한다.
 */
export async function prepareDevAdminMockStorage(): Promise<void> {
  if (!ADMIN_DEV_MOCK) return
  await AsyncStorage.setItem('@hongik_partner_notice_seen', '1').catch(() => {})
}

export type DevAdminIntent =
  | { kind: 'reject'; reportId: number }
  | { kind: 'photo'; reportId: number }
  | { kind: 'suspend'; userId: number }

export type DevAdminCommand =
  | { type: 'session'; value: 'in' | 'out' }
  | { type: 'admin'; value: 'on' | 'forbidden' }
  | { type: 'tab'; value: string }
  | { type: 'section'; value: string }
  | { type: 'intent'; intent: DevAdminIntent }

type Listener = (command: DevAdminCommand) => void
const listeners = new Set<Listener>()
/** 아직 화면에 안 붙은 카드가 나중에 꺼내 쓰도록 남겨 두는 마지막 열기 요청. */
let pendingIntent: DevAdminIntent | null = null

export function parseDevAdminQuery(query: string): DevAdminCommand[] {
  const params = new URLSearchParams(query)
  const commands: DevAdminCommand[] = []
  const session = params.get('session')
  if (session === 'in' || session === 'out') commands.push({ type: 'session', value: session })
  const admin = params.get('admin')
  if (admin === 'on' || admin === 'forbidden') commands.push({ type: 'admin', value: admin })
  const tab = params.get('tab')
  if (tab) commands.push({ type: 'tab', value: tab })
  const section = params.get('section')
  if (section) commands.push({ type: 'section', value: section })
  const open = params.get('open')
  const id = Number(params.get('id'))
  if (open === 'reject' && id) commands.push({ type: 'intent', intent: { kind: 'reject', reportId: id } })
  if (open === 'photo' && id) commands.push({ type: 'intent', intent: { kind: 'photo', reportId: id } })
  if (open === 'suspend' && id) commands.push({ type: 'intent', intent: { kind: 'suspend', userId: id } })
  return commands
}

export function emitDevAdminCommand(command: DevAdminCommand): void {
  if (!ADMIN_DEV_MOCK) return
  if (command.type === 'intent') pendingIntent = command.intent
  listeners.forEach((listener) => listener(command))
}

export function subscribeDevAdminCommand(listener: Listener): () => void {
  if (!ADMIN_DEV_MOCK) return () => {}
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * 열기 요청이 이 컴포넌트를 가리키면(이미 와 있었거나 지금 오면) 한 번 `onMatch` 를 부르고 요청을 지운다
 * (`consume: false` 면 지우지 않아, 화면 전환만 하고 실제로 여는 건 안쪽 컴포넌트에 맡긴다).
 * 개발 목업이 꺼져 있으면 아무것도 하지 않는다.
 */
export function useDevAdminIntent(
  match: (intent: DevAdminIntent) => boolean,
  onMatch: (intent: DevAdminIntent) => void,
  { consume = true }: { consume?: boolean } = {},
): void {
  const matchRef = useRef(match)
  const onMatchRef = useRef(onMatch)
  matchRef.current = match
  onMatchRef.current = onMatch
  useEffect(() => {
    if (!ADMIN_DEV_MOCK) return
    const check = (intent: DevAdminIntent | null) => {
      if (!intent || !matchRef.current(intent)) return
      if (consume) pendingIntent = null
      onMatchRef.current(intent)
    }
    check(pendingIntent)
    return subscribeDevAdminCommand((command) => {
      if (command.type === 'intent') check(command.intent)
    })
  }, [])
}

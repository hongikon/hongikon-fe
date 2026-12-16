import { getPathFromState, type LinkingOptions } from '@react-navigation/native'
import type { RootStackParamList } from './RootNavigator'
import type { NewsStackParamList } from './NewsStackNavigator'
import { SHOW_DEVELOPER_TOOLS } from '../lib/appVariant'

/**
 * 웹 주소 ↔ 화면 연결. 탭·소식 화면마다 주소(`/map`, `/news`, `/news/{id}` …)가 생겨 링크로 공유할 수 있고,
 * 화면 이동이 브라우저 방문 기록에 쌓여 뒤로가기가 사이트를 나가지 않고 이전 화면으로 돌아간다.
 *
 * 웹에서만 켠다(`App.tsx`). 네이티브는 카카오 로그인 복귀(`hongikon://auth/callback`)·푸시 알림 이동이
 * 따로 URL 을 다루고 있어, 딥링크까지 열려면 그쪽과 함께 따로 확인한다.
 *
 * 탭은 한 번 연 화면을 살려 둔 채 가리기만 하므로, 주소가 바뀌어도 지도를 다시 불러오지 않는다.
 * `/admin`·`/temp/*`·`/auth/callback` 은 `App.tsx`·`AuthContext` 가 내비게이션보다 먼저 처리한다 —
 * 그래서 관리 탭 주소는 `/admin` 이 아니라 `/manage` 다.
 */
export const WEB_LINKING: LinkingOptions<RootStackParamList> = {
  prefixes: ['https://hongikon.com'],
  config: {
    // 링크로 상세·학과 소식에 바로 들어와도 그 아래에 탭·소식 목록을 깔아, 앱 안 뒤로 버튼이 갈 곳이 있게 한다.
    initialRouteName: 'Main',
    screens: {
      Main: {
        screens: {
          Map: 'map',
          Community: {
            path: 'community',
            // 게시판·글 주소로 바로 들어와도 아래에 커뮤니티 첫 화면을 깔아 뒤로가기가 갈 곳이 있게 한다(News 와 같다).
            initialRouteName: 'CommunityHome' as never,
            screens: {
              CommunityHome: '',
              CommunityBoard: 'board/:boardId',
              CommunityPost: { path: 'post/:boardId/:postId', parse: { postId: Number } },
              CommunityWrite: { path: 'write', parse: { postId: Number, buildingId: Number } },
              CommunitySearch: 'search',
              CommunityHot: 'hot',
              CommunityCampus: 'campus',
              CommunityBuilding: { path: 'building', parse: { buildingId: Number } },
            },
          },
          News: {
            path: 'news',
            // `/news/dept/{id}` 로 새로고침·진입해도 소식 탭 스택에 소식 목록을 깔아 둔다. 없으면 학과 소식 하나만 남아
            // 뒤로 버튼이 소식 스택에서 갈 곳이 없고, 하단 탭의 뒤로가기(첫 탭으로)로 넘어가 지도 탭이 열렸다.
            // react-navigation 의 PathConfig 타입이 `NavigatorScreenParams<…> | undefined` 인 탭(News)에서 하위 화면 이름을
            // 못 뽑아 initialRouteName 을 undefined 로만 받는다. 값은 소식 스택의 첫 화면 이름이 맞다(NewsStackParamList).
            initialRouteName: 'NewsHome' satisfies keyof NewsStackParamList as never,
            screens: {
              NewsHome: '',
              // 학과 이름은 주소에 ?deptName= 로 붙는다(제목 표시용).
              DeptNews: 'dept/:deptId',
            },
          },
          Ask: 'ask',
          Settings: 'settings',
          Admin: 'manage',
        },
      },
      NewsSearch: 'news/search',
      NewsDetail: 'news/:newsId',
      // 개발자용 화면이라 설정에서도 운영 빌드엔 숨긴다(`SHOW_DEVELOPER_TOOLS`). 주소도 운영 웹(hongikon.com)에선 열지 않는다 —
      // 예전엔 /app-status 를 치면 누구나 빌드·백엔드 버전 화면을 열 수 있었다. 운영에선 모르는 주소처럼 메인 첫 화면으로 간다.
      ...(SHOW_DEVELOPER_TOOLS ? { AppStatus: 'app-status' } : {}),
      Welcome: 'welcome',
      Onboarding: 'onboarding',
      DeptPick: 'onboarding/depts',
    },
  },
  // 목록에서 연 상세는 소식 요약 객체(item)를 들고 있다. 그대로 두면 주소에 객체가 실리므로
  // 공유할 수 있는 `/news/{id}` 로 바꿔 적는다. 그 주소로 들어오면 상세 화면이 id 로 본문을 받는다.
  getPathFromState: (state, options) => getPathFromState(withNewsIdParams(state), options),
}

type LinkState = Parameters<typeof getPathFromState>[0]

function withNewsIdParams(state: LinkState): LinkState {
  return {
    ...state,
    routes: state.routes.map((route) => {
      const params = route.params as { item?: { id: string } } | undefined
      const next = route.name === 'NewsDetail' && params?.item ? { ...route, params: { newsId: params.item.id } } : route
      return next.state ? { ...next, state: withNewsIdParams(next.state as LinkState) } : next
    }),
  } as LinkState
}

const TITLES: Record<string, string> = {
  Map: '지도',
  // 링크·돌아갈 주소로 소식 탭을 처음 열면 탭 안 스택이 아직 안 떠 포커스가 'News' 로 잡힌다 — 그때도 제목을 붙인다.
  News: '소식',
  NewsHome: '소식',
  DeptNews: '학과 소식',
  NewsDetail: '소식',
  NewsSearch: '소식 검색',
  Ask: '물어보기',
  Settings: '설정',
  Admin: '관리',
  AppStatus: '앱 상태',
  DeptPick: '학과 고르기',
}

/** 브라우저 탭 제목. 정적 안내 페이지(`scripts/static-pages.mjs`)와 같은 "화면 | 홍익온" 형식. */
export function formatDocumentTitle(routeName: string | undefined, params: unknown): string {
  const deptName = routeName === 'DeptNews' ? (params as { deptName?: string } | undefined)?.deptName : undefined
  const title = deptName ?? (routeName ? TITLES[routeName] : undefined)
  return title ? `${title} | 홍익온` : '홍익온'
}

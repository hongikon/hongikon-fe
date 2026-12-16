import type { Ionicons } from '@expo/vector-icons'

/** 커뮤니티 게시판(docs/spec/community-tab-plan.md 11장, 처음 8개). */
export type CommunityBoardId = 'campus' | 'info' | 'free' | 'question' | 'market' | 'recruit' | 'lost' | 'works' | 'open'

export interface CommunityBoard {
  id: CommunityBoardId
  name: string
  description: string
  icon: keyof typeof Ionicons.glyphMap
  /**
   * 홍익대 학생(학교 인증)만 들어가는 게시판. 캠퍼스 게시판은 지도에 이미 공개된 제보 모음이라 누구나 본다.
   * 누구나 게시판은 합격자·입학 대기처럼 재학생이 아닌 사람도 로그인만 하면 쓴다(서버 PostBoard.OPEN).
   * 서버도 글 목록·글쓰기 API 에서 같은 기준으로 막아야 한다(앱 안내만으로는 막히지 않는다).
   */
  studentOnly: boolean
  /** 'posts' = 글 게시판(서버 /community/posts), 'reports' = 캠퍼스 제보 목록. */
  source: 'posts' | 'reports'
}

export const COMMUNITY_BOARDS: readonly CommunityBoard[] = [
  { id: 'campus', name: '캠퍼스', description: '지금 캠퍼스 소식', icon: 'map-outline', studentOnly: false, source: 'reports' },
  { id: 'info', name: '정보', description: '꿀팁 나눔', icon: 'bulb-outline', studentOnly: true, source: 'posts' },
  { id: 'free', name: '자유', description: '아무 얘기', icon: 'chatbubbles-outline', studentOnly: true, source: 'posts' },
  { id: 'question', name: '질문', description: '물어봐요', icon: 'help-circle-outline', studentOnly: true, source: 'posts' },
  { id: 'market', name: '장터', description: '사고팔기', icon: 'pricetags-outline', studentOnly: true, source: 'posts' },
  { id: 'recruit', name: '모집', description: '팀원 구해요', icon: 'people-outline', studentOnly: true, source: 'posts' },
  { id: 'lost', name: '분실물', description: '찾아요·주웠어요', icon: 'search-outline', studentOnly: true, source: 'posts' },
  { id: 'works', name: '작업', description: '작품 자랑', icon: 'color-palette-outline', studentOnly: true, source: 'posts' },
  { id: 'open', name: '누구나', description: '학교 인증 없이', icon: 'sparkles-outline', studentOnly: false, source: 'posts' },
]

/** 서버 PostBoard 이름('FREE') → 앱 게시판. 모르는 값이면 null. */
export function boardFromApi(name: string): CommunityBoard | null {
  return COMMUNITY_BOARDS.find((board) => board.id === name.toLowerCase()) ?? null
}

export function findCommunityBoard(id: CommunityBoardId): CommunityBoard {
  return COMMUNITY_BOARDS.find((board) => board.id === id) ?? COMMUNITY_BOARDS[1]
}

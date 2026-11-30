import type { Ionicons } from '@expo/vector-icons'

/** 커뮤니티 게시판(docs/spec/community-tab-plan.md 11장, 처음 8개). */
export type CommunityBoardId = 'campus' | 'info' | 'free' | 'question' | 'market' | 'recruit' | 'lost' | 'works'

export interface CommunityBoard {
  id: CommunityBoardId
  name: string
  description: string
  icon: keyof typeof Ionicons.glyphMap
  /**
   * 홍익대 학생(학교 메일 인증)만 들어가는 게시판. 캠퍼스 게시판은 지도에 이미 공개된 제보 모음이라 누구나 본다.
   * 서버도 글 목록·글쓰기 API 에서 같은 기준으로 막아야 한다(앱 안내만으로는 막히지 않는다).
   */
  studentOnly: boolean
}

export const COMMUNITY_BOARDS: readonly CommunityBoard[] = [
  { id: 'campus', name: '캠퍼스', description: '행사·전시·팝업 제보 모음, 지도에서 보기', icon: 'location-outline', studentOnly: false },
  { id: 'info', name: '정보', description: '학교생활에 도움 되는 정보', icon: 'information-circle-outline', studentOnly: true },
  { id: 'free', name: '자유', description: '무엇이든 이야기해요', icon: 'chatbubbles-outline', studentOnly: true },
  { id: 'question', name: '질문', description: '궁금한 것을 물어봐요', icon: 'help-circle-outline', studentOnly: true },
  { id: 'market', name: '장터', description: '교재·미술 재료 팝니다·삽니다·나눔', icon: 'pricetags-outline', studentOnly: true },
  { id: 'recruit', name: '모집', description: '팀플·공모전·스터디·동아리', icon: 'people-outline', studentOnly: true },
  { id: 'lost', name: '분실물', description: '잃어버렸어요·주웠어요', icon: 'search-outline', studentOnly: true },
  { id: 'works', name: '작업', description: '작업·작품 보여 주고 크리틱 받기', icon: 'color-palette-outline', studentOnly: true },
]

export function findCommunityBoard(id: CommunityBoardId): CommunityBoard {
  return COMMUNITY_BOARDS.find((board) => board.id === id) ?? COMMUNITY_BOARDS[1]
}

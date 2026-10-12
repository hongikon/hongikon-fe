import { PARTNER_NOTICE_TEXT } from '../components/map/PartnerNoticeModal'

export interface AppNotice {
  id: string
  title: string
  date: string
  body: string
}

/** 최신순. 날짜는 'YYYY.MM.DD'. 앱에 실제로 있는 기능만 적는다(길찾기는 아직 꺼져 있다 — ROUTE_FINDING_ENABLED). */
export const APP_NOTICES: AppNotice[] = [
  {
    id: '6',
    title: '앱 이름이 캠퍼스온으로 바뀌었어요',
    date: '2026.10.12',
    body:
      '홍익온이 캠퍼스온(CAMPUS ON)으로 이름을 바꿨어요.\n\n' +
      '기능과 계정, 구독·북마크는 그대로예요. 따로 할 일은 없어요.\n\n' +
      '캠퍼스온은 홍익대학교 학생이 만든 비공식 서비스로, 학교와 공식 관계가 없어요.',
  },
  {
    id: '5',
    title: '홍익온 v1.0.0 출시',
    date: '2026.10.01',
    body:
      '홍익온이 출시됐어요.\n\n' +
      '· 지도: 캠퍼스 건물과 편의 시설, 학생 제휴 업체를 한눈에 볼 수 있어요.\n' +
      '· 소식: 학과·학교 공지를 구독하고 북마크해 두세요. 새 공지는 알림으로 받을 수 있어요(로그인 필요).\n' +
      '· 제보: 캠퍼스에서 벌어지는 일을 지도에 제보할 수 있어요. 운영진 확인 뒤 지도에 올라가요(로그인 필요).\n\n' +
      '불편한 점이나 바라는 기능은 설정 > 문의하기로 알려 주세요.',
  },
  {
    id: '4',
    title: '제휴 정보 안내',
    date: '2026.08.20',
    body: PARTNER_NOTICE_TEXT,
  },
]

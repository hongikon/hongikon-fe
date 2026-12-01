import type { ReportDayHours } from '../utils/map/report/reportSchedule'
import type { Exhibition, Facility, FacilityKind, Partner, ReportCategory } from '../types'

/**
 * 관리자 API 응답 타입. 계약은 백엔드 `feat/admin-console` 의 관리자 API 스펙을 따른다.
 * 날짜는 존 정보 없는 LocalDateTime 문자열(`2026-09-30T12:34:56`)이다 — `format.ts` 의
 * `parseServerDate` 로만 해석한다.
 */

export type ReportStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'HIDDEN' | 'DELETED'
/** 목록 조회 필터. `ALL` 은 DELETED 를 뺀 전부. */
export type ReportStatusFilter = Exclude<ReportStatus, 'DELETED'> | 'ALL'
/** PATCH 로 바꿀 수 있는 목표 상태. PENDING 으로 되돌리는 건 허용되지 않는다. */
export type ReportTargetStatus = Exclude<ReportStatus, 'PENDING'>

export type FlagReason = 'FALSE_INFO' | 'SPAM' | 'INAPPROPRIATE' | 'PRIVACY' | 'ETC'

export type FeedbackStatus = 'OPEN' | 'RESOLVED'
export type FeedbackStatusFilter = FeedbackStatus | 'ALL'

export type CrawlerTrigger = 'SCHEDULED' | 'MANUAL'

export interface AdminOverview {
  server: { version: string | null; buildTime: string | null }
  /** upcoming: 승인했지만 아직 시작 전(예정). 이 값을 주기 전 서버는 없다. */
  reports: { pending: number; active: number; hidden: number; rejected: number; upcoming?: number }
  feedback: { open: number }
  news: { total: number; missingDepartment: number }
  /** 검토할 신고된 댓글 수(마지막 검토 뒤 신고가 들어온 공개·자동 숨김 댓글). 이 기능 전 서버는 필드가 없다. */
  comments?: { flaggedPending: number }
  /** 서버 메모리에만 있어 재시작 후 첫 실행 전까지 각 필드가 null 이다. */
  crawler: {
    running: boolean
    lastStartedAt: string | null
    lastFinishedAt: string | null
    lastSavedCount: number | null
    lastError: string | null
    lastTrigger: CrawlerTrigger | null
  }
}

export interface AdminReport {
  id: number
  status: ReportStatus
  category: ReportCategory
  customCategoryLabel: string | null
  title: string
  content: string | null
  /** 첨부 사진 보기 URL(presigned GET, 약 1시간). 사진이 없거나 반려·삭제로 지워졌으면 null. 이전 서버는 필드 자체가 없다. */
  imageUrl?: string | null
  /** 사진 보기 URL 들(최대 3장, 등록 순서). 여러 장 기능 전 서버는 없다 — `reportImageUrls` 로 읽는다. */
  imageUrls?: string[]
  buildingId: number | null
  /** 캠퍼스 밖(홍대 생활권) 제보는 건물·층이 없고 장소 설명(placeLabel)만 있다(10-27). */
  buildingName: string | null
  floor: number | null
  /** 작성자가 적은 장소 설명. */
  placeLabel?: string | null
  lat: number | null
  lng: number | null
  startsAt: string
  endsAt: string
  /** 여러 날 제보의 날짜별 운영 시간(한국 시간). 한 번짜리·이전 서버는 없음. */
  days?: ReportDayHours[] | null
  createdAt: string
  authorId: number | null
  /**
   * 화면에 쓰지 않는다. 예전 서버는 로그인(카카오/Apple) 닉네임 원문을, 새 서버는 authorDisplayName 과 같은 값을 보낸다
   * (개인정보 최소 처리 — 원문은 회원 카드의 "로그인 닉네임 보기"로만).
   */
  authorNickname?: string | null
  /** 앱 사용자에게 보이는 이름(앱 닉네임 또는 가린 이름 "홍**"). 앱 닉네임 기능 전 서버는 없음. */
  authorDisplayName?: string | null
  /** 작성자 공개 회원 번호(K7Q2M9XA4D). 로그인 닉네임 가리기 전 서버는 없다 — 그때는 #id. */
  authorMemberCode?: string | null
  flagCount: number
  moderationNote: string | null
  reviewedAt: string | null
}

export interface AdminReportFlag {
  id: number
  reason: FlagReason
  /** 화면에 쓰지 않는다. 예전 서버는 로그인 닉네임 원문, 새 서버는 reporterDisplayName 과 같은 값. */
  reporterNickname?: string | null
  createdAt: string
  /** 아래 셋은 로그인 닉네임 가리기 이후 서버만 보낸다. 없으면 신고자 이름 없이 보여 준다. */
  reporterId?: number | null
  /** 앱 닉네임 또는 가린 이름("홍**") */
  reporterDisplayName?: string | null
  reporterMemberCode?: string | null
}

/** 댓글 상태(hongikon-be `ReportCommentStatus`). 공개 목록에는 VISIBLE 만 나간다. */
export type AdminCommentStatus = 'VISIBLE' | 'HIDDEN' | 'DELETED'

/**
 * `GET /admin/reports/{id}/comments` 의 한 줄(`AdminCommentResponse`). 숨김·삭제 포함.
 * 작성자는 표시 이름 + 회원 번호로만 보여 준다 — authorNickname(로그인 닉네임 원문일 수 있음)은 화면에 쓰지 않는다.
 */
export interface AdminComment {
  id: number
  reportId: number
  /** 답글이면 최상위 댓글 id */
  parentId?: number | null
  content: string
  status: AdminCommentStatus
  authorId: number
  /** 화면에 쓰지 않는다(예전 서버는 로그인 닉네임 원문). */
  authorNickname?: string | null
  authorDisplayName: string | null
  /** 작성자 공개 회원 번호. 서버가 아직 안 보내면 #id. */
  authorMemberCode?: string | null
  flagCount: number
  /** 사유별 신고 수. 예: { SPAM: 2, PRIVACY: 1 } */
  flagReasons: Partial<Record<FlagReason, number>>
  createdAt: string
  reviewedAt: string | null
}

/**
 * `GET /admin/comments?filter=flagged` 의 한 줄(`AdminFlaggedCommentResponse`). 관리자 댓글 응답에 제보 제목·상태와
 * 검토 뒤 신고 수를 더한 것. 신고자는 오지 않는다(사유별 수만).
 */
export interface AdminFlaggedComment extends AdminComment {
  reportTitle: string
  reportStatus: ReportStatus
  /** 마지막 관리자 검토 뒤 들어온 신고 수 — 자동 숨김(3건) 기준과 같다. */
  pendingFlagCount: number
  lastFlaggedAt: string | null
}

export interface AdminFlaggedCommentList {
  comments: AdminFlaggedComment[]
  /** 검토할 전체 수(목록은 최대 200건). */
  total: number
}

export interface AdminFeedback {
  id: number
  content: string
  contact: string | null
  userId: number | null
  /** 화면에 쓰지 않는다. 예전 서버는 로그인 닉네임 원문, 새 서버는 userDisplayName 과 같은 값. */
  userNickname?: string | null
  status: FeedbackStatus
  createdAt: string
  resolvedAt: string | null
  /** 작성자 표시 이름(앱 닉네임 또는 "홍**")·회원 번호. 로그인 닉네임 가리기 전 서버는 없다. */
  userDisplayName?: string | null
  userMemberCode?: string | null
  /** 공식 계정 신청이면 신청서에 적힌 단체 이름(공식 이름 칸에 미리 채운다). 아니면 null, 이 기능 전 서버는 키가 없다. */
  officialRequestName?: string | null
}

export type UserStatus = 'ACTIVE' | 'SUSPENDED'

/**
 * `GET /admin/users` 한 줄(백엔드 `AdminUserResponse`). 연락처·로그인 닉네임 원문은 오지 않는다(개인정보 최소 처리) —
 * 원문은 `revealLoginName`(GET /admin/users/{id}/login-name)으로만 본다.
 */
/** 회원 화면에서 검색어 없이 볼 목록(GET /admin/users?list=). 검색어가 있으면 쓰지 않는다. */
export type AdminUserList = 'SUSPENDED' | 'OFFICIAL' | 'ADMIN'

export interface AdminUser {
  id: number
  /** 공개 회원 번호(영문 대문자·숫자 10자리, 예: K7Q2M9XA4D). 회원 번호를 내려 주기 전 서버면 없다 — 그때는 #id 를 보여 준다. */
  memberCode?: string | null
  /** 화면에 쓰지 않는다. 예전 서버는 로그인 닉네임 원문, 새 서버는 displayName 과 같은 값. */
  nickname?: string | null
  /** 앱 사용자에게 보이는 이름(앱 닉네임, 없으면 가린 이름 "홍**"). */
  displayName?: string | null
  /**
   * 회원이 직접 정한 앱 닉네임. 없으면 null(→ 카드에 "앱 닉네임 없음"). 키 자체가 없으면 로그인 닉네임 가리기 전
   * 서버라 앱 닉네임 유무를 알 수 없다.
   */
  appNickname?: string | null
  socialType: 'KAKAO' | 'GOOGLE' | 'APPLE' | string
  role: 'USER' | 'ADMIN' | string
  status: UserStatus
  suspendedReason: string | null
  suspendedAt: string | null
  createdAt: string
  /**
   * 정지·위반 삭제 이력이 있던 계정으로 다시 가입한 회원의 이전 기록(탈퇴 후 1년 분리 보관, 백엔드 WithdrawRetention).
   * 해당 없거나 그 기능 전 서버면 null/없음.
   */
  priorHistory?: AdminUserPriorHistory | null
  /** 운영진이 붙인 공식 이름(학생회 등). 없으면 null. 이 기능 전 서버는 키가 없다. */
  officialName?: string | null
  /**
   * 공식 계정 신청을 보낸 회원인지. 서버는 신청한 회원(또는 이미 공식 계정)에게만 공식 이름을 붙여 준다 — false 면 지정 버튼을
   * 숨긴다. 이 기능 전 서버는 키가 없다(그때는 예전처럼 버튼을 보여 준다).
   */
  officialRequested?: boolean
}

/** `GET /admin/users/{id}/login-name` — 로그인(카카오/Apple) 닉네임 원문. 버튼을 눌렀을 때만 부른다. */
export interface AdminLoginName {
  userId: number
  loginNickname: string
  socialType: string
}

export interface AdminUserPriorHistory {
  withdrawnAt: string
  retainUntil: string
  rejoinedAt: string | null
  suspendedAt: string | null
  suspendedReason: string | null
  wasSuspendedAtWithdrawal: boolean
  /** 운영진이 위반으로 삭제한 제보 수 */
  violationReportCount: number
}

/**
 * 신고된 게시판 글·댓글 한 줄(`GET /admin/community/flagged`, 서버 `AdminFlaggedPostItem`). 글과 댓글을 kind 로 가른다.
 * 운영진은 익명이어도 실제 작성자(표시 이름·회원 번호)를 본다. 신고자는 없다.
 */
export interface AdminFlaggedCommunityItem {
  kind: 'POST' | 'COMMENT'
  /** 글이면 글 id, 댓글이면 댓글 id */
  id: number
  postId: number
  parentId: number | null
  board: string
  postTitle: string
  /** 글 본문 또는 댓글 내용 */
  content: string
  status: AdminCommentStatus
  anonymous: boolean
  authorId: number
  authorDisplayName: string
  authorMemberCode: string | null
  flagCount: number
  flagReasons: Partial<Record<FlagReason, number>>
  /** 마지막 검토 뒤 신고 수. 처리 직후 응답은 0 */
  pendingFlagCount: number
  createdAt: string
  reviewedAt: string | null
  lastFlaggedAt: string | null
}

export interface AdminFlaggedCommunityList {
  items: AdminFlaggedCommunityItem[]
  total: number
}

export type AdminSection =
  | 'dashboard'
  | 'reports'
  | 'comments'
  | 'community'
  | 'users'
  | 'feedback'
  | 'askFeedback'
  | 'partners'
  | 'facilities'
  | 'roads'
  | 'exhibitions'
  | 'notices'
  | 'tools'

// ── 지도 데이터(제휴업체·편의시설) 관리 — `GET/POST/PUT/DELETE /admin/map/*` ──────────────

/** 제휴업체. `GET /map/data` 의 partner 와 같은 모양이고 `id` 는 code(예: 'cafe-sunny-house'). */
export type AdminPartner = Partner

/** 추가·수정 요청 본문. 추가할 때 `id` 를 비우면 서버가 `p-<랜덤8>` 을 만든다. */
export type AdminPartnerInput = Omit<Partner, 'id'> & { id?: string }

/** 편의시설. map/data 의 facility(`buildingName` = 건물 표시 이름) + 건물 code. */
export interface AdminFacility extends Omit<Facility, 'unavailable'> {
  buildingCode: string
  /** 관리자가 둔 값 그대로(종료일이 지났어도 true 일 수 있다 — 그때 지도에는 이미 안 보인다). */
  unavailable: boolean
  unavailableReason?: string
  /** KST 'yyyy-MM-ddTHH:mm'. 없으면 바로부터. */
  unavailableFrom?: string
  /** KST 'yyyy-MM-ddTHH:mm'. 없으면 풀 때까지. */
  unavailableUntil?: string
}

/** 추가·수정 요청 본문. 건물은 표시 이름 대신 code 로 가리킨다. 추가할 때 `id` 를 비우면 서버가 `f-<랜덤8>`. */
export interface AdminFacilityInput {
  id?: string
  kind: FacilityKind
  buildingCode: string
  floor?: number
  note?: string
  lat?: number
  lng?: number
  /** 이용 불가 표시(11-22). 풀면 사유·종료일도 지운다. */
  unavailable: boolean
  unavailableReason?: string
  /** KST 'yyyy-MM-ddTHH:mm', 이때부터 이용 불가. 비우면 지금부터. */
  unavailableFrom?: string
  /** KST 'yyyy-MM-ddTHH:mm', 이때까지 이용 불가. 비우면 풀 때까지. */
  unavailableUntil?: string
}

// ── 길 관리(길찾기 통행 제한) — `/admin/map/walk-restrictions`, `/admin/map/walk-graph` (11-22) ──────────────

/** ENTRANCE: 출입구 라벨로 건물에 드나들지 않음 · EDGE: 'a|b' 구간을 지나지 않음 · BUILDING_PASS: 건물 code 안을 지나가지 않음. */
export type WalkRestrictionKind = 'ENTRANCE' | 'EDGE' | 'BUILDING_PASS'

/** RULE 상시 길 규칙(안 쓰는 문·지나가지 않는 건물, 기간 없음, 앱에 금지 표시 안 함) · CLOSURE 공사·행사 같은 임시 통제. */
export type WalkRestrictionPurpose = 'RULE' | 'CLOSURE'

/** 임시 통제 이유. */
export type WalkClosureCause = 'CONSTRUCTION' | 'EVENT' | 'OTHER'

export interface AdminWalkRestriction {
  id: number
  purpose: WalkRestrictionPurpose
  cause?: WalkClosureCause | null
  kind: WalkRestrictionKind
  target: string
  /** 사람이 읽는 대상('문헌관 MH동 지하 1층 출입구'). */
  label: string
  reason?: string | null
  /** KST 'yyyy-MM-ddTHH:mm'. 없으면 만든 때부터. */
  startsAt?: string | null
  /** KST 'yyyy-MM-ddTHH:mm'. 없으면 풀 때까지. */
  endsAt?: string | null
  /** UPCOMING 기간 전 · ACTIVE 길찾기가 피하는 중 · ENDED 끝남. */
  phase: 'UPCOMING' | 'ACTIVE' | 'ENDED'
  active: boolean
  createdAt: string
}

export interface AdminWalkRestrictionInput {
  purpose: WalkRestrictionPurpose
  cause?: WalkClosureCause
  kind: WalkRestrictionKind
  target: string
  reason?: string
  startsAt?: string
  endsAt?: string
}

/** 길찾기 경로망 정점. type: 0 길, 1 출입구, 2 엘리베이터, 3 계단. 건물 안 정점은 id 에 '@' 가 있다. */
export interface AdminWalkVertex {
  id: string
  lat: number
  lng: number
  building?: string | null
  floor?: number | null
  type: number
  label?: string | null
}

export interface AdminWalkGraph {
  vertices: AdminWalkVertex[]
  edges: { a: string; b: string; kind: string }[]
  buildings: { code: string; name: string; lat: number; lng: number }[]
}

/** 전시. `GET /map/data` 의 exhibition 과 같은 모양이고, 관리 목록에는 끝난 전시도 온다. */
export type AdminExhibition = Exhibition

/** 추가·수정 요청 본문. `facilityId` 는 '행사·전시' 시설 코드여야 한다(아니면 서버가 400). */
export type AdminExhibitionInput = Omit<Exhibition, 'id'>

/** 편의시설이 속한 건물을 고를 때 쓰는 목록(`GET /admin/map/buildings`). name 은 표시 이름. */
export interface AdminBuildingOption {
  id: number
  code: string
  name: string
}

/** 대시보드 수치와 그 요청 상태. 웹 콘솔은 AdminApp, 앱 관리 탭은 AdminAccessProvider 가 들고 있다. */
export interface OverviewState {
  data: AdminOverview | null
  loading: boolean
  error: string | null
  /** 마지막으로 성공한 시각(ms) */
  updatedAt: number | null
  refresh: () => void
}

// ── 물어보기 피드백 — `GET/PATCH /admin/ask/feedback` (11-06) ──────────────

export type AskFeedbackReasonCode = 'WRONG' | 'OUTDATED' | 'OFF_TOPIC' | 'NOT_ENOUGH'
export type AskFeedbackFilter = 'OPEN' | 'REVIEWED' | 'ALL'

export interface AdminAskHandoff {
  feedbackId: number
  content: string
  contact: string | null
  status: FeedbackStatus
  createdAt: string
  /** presigned GET(1시간). 문의를 처리 완료하면 사진이 지워져 빈 배열 */
  imageUrls: string[]
}

/** '해결 안 됨' 답 한 건. ROUTE=서버 답(answer·references), FLOW=앱 안내 흐름 답(flowId·nodeId). */
export interface AdminAskFeedbackItem {
  source: 'ROUTE' | 'FLOW'
  id: number
  createdAt: string
  question: string
  answer: string | null
  outcome: string
  flowId: string | null
  nodeId: string | null
  references: string[]
  nodeIds: string[]
  reason: AskFeedbackReasonCode | null
  reviewedAt: string | null
  handoffs: AdminAskHandoff[]
}

export interface AdminAskFeedbackResponse {
  days: number
  items: AdminAskFeedbackItem[]
  /** 이유별 개수(NONE=이유 안 고름) */
  reasons: Record<string, number>
}

/** GET /admin/ask/feedback/report — 주간 요약(11-06). */
export interface AdminAskReportGroup {
  kind: 'GUIDE' | 'UNMATCHED'
  key: string
  label: string
  count: number
  open: number
  reasons: Record<string, number>
  questions: string[]
}

export interface AdminAskReport {
  days: number
  questions: number
  resolvedYes: number
  resolvedNo: number
  reasons: Record<string, number>
  groups: AdminAskReportGroup[]
}

/** 운영진 확인 안내 — `GET/POST/PATCH /admin/ask/notes`. */
export interface AdminAskNote {
  id: number
  question: string
  answer: string
  askRef: string | null
  active: boolean
  createdBy: number | null
  createdAt: string
  updatedAt: string
}

// ── 앱 공지사항 — `GET/POST/PUT/DELETE /admin/notices` (11-09) ──────────────

/** 관리자 공지 한 건. 시각은 서버 그대로(UTC, 존 없음) — parseServerTime 으로 읽는다. */
export interface AdminNotice {
  id: number
  title: string
  body: string
  publishAt: string
  popupUntil: string | null
  popupText: string | null
  /** SCHEDULED = 게시 전(예약), PUBLISHED = 앱에 보이는 중. */
  status: 'SCHEDULED' | 'PUBLISHED'
  createdAt: string
  updatedAt: string
}

/** 공지 추가·수정 본문. 시각은 toISOString()(UTC). popupUntil 이 없으면 팝업 없이 목록에만. */
export interface AdminNoticeInput {
  title: string
  body: string
  publishAt: string
  popupUntil?: string
  popupText?: string
}

import type { ReportDayHours } from '../utils/map/report/reportSchedule'
import type { CategoryKey } from '../constants/colors'

export type BuildingCategory = '강의' | '식당' | '편의' | '주차'

export interface ExternalLink {
  label: string
  url: string
}

/**
 * 건물 한 곳에 출입구가 여럿이고, 층에 따라 실제로 드나드는 문이 달라질 때 쓴다.
 * `minFloor`~`maxFloor` 범위(포함)에 속한 층을 고르면 이 좌표로 경로를 잇는다.
 * 좌표는 확인된 값만 채운다(추정 금지). 이 배열이 없거나 고른 층이 어느 범위에도
 * 안 걸리면 `Building.lat/lng`(대표 좌표)를 그대로 쓴다.
 */
export interface BuildingEntrance {
  label: string
  lat: number
  lng: number
  minFloor: number
  maxFloor: number
}

export interface Building {
  /**
   * 서버 `buildings.id`. 지도 데이터(`GET /map/data`)로 받은 건물에만 있다. 제보(`POST /reports`)의
   * `buildingId` 로 그대로 쓴다.
   */
  id?: number
  /** 서버 건물 code(예: `hongik_r`). 관리자 화면에서 편의시설이 속한 건물을 가리킬 때 쓴다. */
  code?: string
  /** 화면에 보이는 이름(예: '홍문관 R동'). 서버의 `display_name`(없으면 `name`). */
  name: string
  /** 서버의 짧은 이름(예: '홍문관'). 장소 설명에 건물명이 있는지 볼 때 쓴다. 예전 지도 데이터엔 없다. */
  shortName?: string
  lat: number
  lng: number
  color: string
  category: BuildingCategory
  type: string
  /** 지상 층수. 확인된 값만 채운다. 없으면 층 선택 다이얼을 건너뛴다. */
  floors?: number
  /** 지하 층수. 지하가 없으면 생략한다. */
  basementFloors?: number
  /**
   * 고를 수 있는 층 목록(서버 buildings.floor_levels, 11-10). 범위로 못 적는 건물(홍문관: B1 없이 L=0)도 그대로. 있으면 floors·
   * basementFloors 보다 먼저 쓴다. 0 은 로비층 L.
   */
  floorLevels?: number[]
  /** 층별로 다른 출입구를 쓰는 건물만 채운다. `BuildingEntrance` 참고. */
  entrances?: BuildingEntrance[]
  /** 확인된 값만 채운다. 미확인 건물은 비워두고 배너에서 숨긴다. */
  hours?: string
  description?: string
  facilities?: string[]
  contact?: string
  link?: ExternalLink
  boundary?: [number, number][]
  /**
   * 본 덩어리에서 떨어져 있는 나머지 영역들. 한 건물이 붙어 있지 않은 여러
   * 블록으로 이뤄진 경우에만 채운다(인문사회관 B동처럼).
   * 화면에는 그리지 않고 `boundary` 와 함께 탭 판정에만 쓰인다.
   */
  extraBoundaries?: [number, number][][]
}

/** 실외 보행로 중간점. 사용자가 실제로 확인한 좌표만 채운다(추정 금지). */
export interface PathWaypoint {
  id: string
  lat: number
  lng: number
}

/**
 * 실외 간선(양방향). 각 값은 `PathWaypoint.id` 이거나 건물 출입구를 가리키는
 * '건물명' 또는 '건물명#출입구라벨'(라벨은 `BuildingEntrance.label` 과 정확히
 * 일치) 문자열이다. 건물 쪽 좌표는 지도 데이터(서버 `GET /map/data`)의 건물을 그대로 참조하며 여기 다시
 * 적지 않는다 — `src/utils/pathAudit.ts` 의 resolveRef 가 해석한다(9월 경로망, 개발 화면용).
 */
export type PathEdge = [string, string]

/**
 * 지도에 무엇을 올릴지 고르는 최상단 필터. 한 번에 한 갈래만 본다.
 * 편의시설(화면 이름 '학교 시설')·제휴 업체를 같이 띄우면 마커가 뒤섞여 어느 쪽인지 알 수 없다.
 *
 * '이벤트' 갈래는 10-27 에 없앴다. 전시는 학교 시설의 '행사·전시' 종류 칩으로, 제보는 갈래와 따로
 * 켜고 끄는 레이어(`reportsOn`, 지도 오른쪽 아래 메뉴)로 옮겼다.
 */
export type MapLayer = '편의시설' | '제휴업체'

/**
 * 편의시설 종류. 유니온에 적은 순서가 곧 칩 순서다.
 *
 * 처음에는 '프린터'와 '성적프린터'를 나눴는데 학생이 찾는 방식과 맞지 않아
 * '프린터' 하나로 합쳤다. 뽑는 기기는 종류를 가리지 않고 '프린터', 창구에서
 * 사람을 거쳐 받는 것은 '증명서 발급' 으로 가른다.
 *
 * '행사·전시'는 미술관·박물관처럼 **상설로 열려 있는 공간**이다. 지금 벌어지는
 * 일회성 행사는 제보(`ReportCategory`)가 맡는다. 축이 다르니 섞지 않는다.
 */
export type FacilityKind =
  | '프린터'
  | '증명서 발급'
  | '열람실'
  | '스터디룸'
  | '정수기'
  | '카페'
  | '식당'
  | '편의점'
  | '은행·ATM'
  | '라운지'
  | '수면실'
  | '학생처'
  | '학과사무실'
  | '행사·전시'
  | '흡연구역'
  | '엘리베이터'

/**
 * 캠퍼스 편의시설 한 곳.
 *
 * 좌표를 직접 들고 있지 않고 건물을 가리킨다. 편의시설은 건물 안에 있어
 * 개별 좌표를 따로 확인할 방법이 없는 반면, 건물 좌표는 이미 검증돼 있기
 * 때문이다(지도 데이터의 건물 — 추정 좌표는 넣지 않는다).
 * 지도 핀은 `buildingName` 으로 찾은 건물의 좌표에 찍힌다.
 */
export interface Facility {
  id: string
  kind: FacilityKind
  /** 지도 데이터 건물의 `name`(표시 이름)과 정확히 일치해야 한다. 못 찾으면 지도에서 빠진다. */
  buildingName: string
  /** 확인된 경우에만 채운다. 표기는 `formatFloor` 규칙을 따른다. */
  floor?: number
  /** '2층 복사실 옆' 처럼 건물 안에서의 위치를 덧붙일 때만 쓴다. */
  note?: string
  /**
   * 실측 GPS 위치(야외 흡연장처럼 건물 밖에 있는 시설). 있으면 지도에서 건물 중심이 아니라
   * 이 지점에 따로 찍는다. 사용자가 현장에서 잰 값만 넣는다(고도는 버리고 위도·경도만).
   */
  lat?: number
  lng?: number
  /** 관리자가 '이용 불가'로 둔 시설(11-22). 오늘 이용할 수 없을 때만 온다 — 지도 핀에 금지 배지, 시트에 사유·종료일. */
  unavailable?: FacilityUnavailable
}

export interface FacilityUnavailable {
  reason?: string
  /** KST 'yyyy-MM-ddTHH:mm', 이때까지(포함). 없으면 관리자가 풀 때까지. */
  until?: string
}

/**
 * '행사·전시' 시설(현대미술관 1관·2관, 박물관 …)에서 열리는 전시 하나. `GET /map/data` 의 `exhibitions`.
 * 서버가 이미 끝나지 않았고 60일 안에 시작하는 것만 골라 준다. 날짜는 한국 날짜 'YYYY-MM-DD' 이고 양끝을 포함한다.
 */
export interface Exhibition {
  id: number
  /** 전시가 열리는 시설의 `Facility.id`(예: 'hi-mh-4f-exhibition'). */
  facilityId: string
  title: string
  startsOn: string
  endsOn: string
  /** '10:00~18:00 (일 휴관)' 처럼 자유 문구. */
  hours?: string
  description?: string
  link?: ExternalLink
}

/**
 * 제휴를 맺은 주체. 필터 1단(위쪽 칩 줄)에 해당한다.
 * 유니온에 적은 순서가 곧 칩 순서다.
 */
export type PartnerAffiliation =
  | '총학생회'
  | '기숙사'
  | '미술대학'
  | '공과대학'
  | '문과대학'
  | '경영대학'
  | '건축도시대학'
  | '법과대학'
  | '사범대학'
  | '경제학부'
  | '캠퍼스자율전공(서울)'
  | '공연예술학부'
  | '디자인·예술경영학부'

/** 제휴 업체 업종. 필터 2단(아래쪽 칩 줄)에 해당한다. */
export type PartnerCategory =
  | '카페'
  | '주점'
  | '음식'
  | '의료/미용'
  | '문화'
  | '기타'
  | '교육'

/**
 * 지도 마커 배지 아이콘을 카테고리 기본값 대신 개별 지정하는 키.
 * 한 카테고리에 이질적 업종이 섞일 때 쓴다. 예를 들어 '의료/미용'의
 * 기본 아이콘은 가위(미용)이지만, 건강검진센터는 '병원'으로 덮어쓴다.
 */
export type PartnerMapIcon = '병원'

/**
 * 소속별로 혜택이 다를 때 쓰는 예외 항목. 같은 가게라도 제휴를 맺은 주체마다
 * 조건이 달라지는 경우가 있다(예: 서브웨이 상수점은 총학생회가 '학기 중' 조건,
 * 경제학부는 '사이드 메뉴 단독 구매 시 제외' 조건).
 */
export interface PartnerAffiliationBenefit {
  affiliation: PartnerAffiliation
  benefit: string
}

/** 소속 하나의 제휴 종료일(YYYY-MM-DD, 이 날까지). 기한이 있는 소속만 서버가 내려준다. */
export interface PartnerAffiliationEnd {
  affiliation: PartnerAffiliation
  endsOn: string
}

/**
 * 제휴 업체 한 지점. 지점이 여러 곳인 브랜드(옵틱라이프·로얄짐 등)는
 * 지점마다 별도 항목으로 둔다. 지도에 찍히는 단위가 지점이기 때문이다.
 */
export interface Partner {
  id: string
  name: string
  category: PartnerCategory
  /**
   * 이 업체와 제휴를 맺은 주체들. 한 가게가 총학생회와 단과대 양쪽과
   * 계약한 경우가 있어 배열로 둔다.
   * 아직 확인되지 않은 업체는 비워두고, 1단 필터에서 걸러지지 않게 한다.
   */
  affiliations?: PartnerAffiliation[]
  /**
   * 지도 마커 아이콘을 카테고리 기본값 대신 덮어쓴다. 값이 없으면 카테고리
   * 아이콘을 쓴다. '의료/미용' 중 건강검진센터를 '병원'으로 구분할 때 쓴다.
   */
  mapIcon?: PartnerMapIcon
  /** 좌표는 사용자가 확인해 제공한 값만 넣는다. 추정하지 않는다. */
  lat: number
  lng: number
  /** 제휴 혜택. 아직 확정되지 않은 업체는 비워두고 시트에서 줄을 숨긴다. */
  benefit?: string
  /**
   * 소속별로 혜택이 다른 **예외만** 적는다. 여기 없는 소속은 위 benefit 을 따른다.
   * 대부분의 업체는 모든 제휴처에 같은 혜택을 주므로 비워둔다.
   * 충돌 사례와 판단 근거는 `docs/partner-data-conflicts.md` 에 정리한다.
   */
  affiliationBenefits?: PartnerAffiliationBenefit[]
  address?: string
  hours?: string
  contact?: string
  link?: ExternalLink
  /**
   * 기간 한정 제휴가 끝나는 날(YYYY-MM-DD, 이 날까지). 없으면 기한 없음.
   * 이 날이 지나면 서버가 지도 데이터에서 빼므로 앱은 따로 거르지 않는다.
   */
  endsOn?: string
  /**
   * 소속별 제휴 종료일. 같은 업체라도 한 소속 제휴만 기간 한정일 수 있다(예: 미술대학 제휴만 12/31 까지).
   * 지나면 서버가 그 소속만 빼고 내려준다.
   */
  affiliationEnds?: PartnerAffiliationEnd[]
  /**
   * 이 업체만의 이용 방법. 있으면 소속별 기본 안내(학생증 제시 등) 대신 이것을 보여 준다 —
   * 예: 에버랜드는 학생증이 아니라 "게시물 QR코드 스캔 / 인증코드 입력 / 이용권 구매". " / " 로 단계를 나눈다.
   */
  usageNote?: string
  /**
   * 관리자가 "근처 알림 대상"으로 켠 업체만 true(아니면 서버가 생략). 근처 제휴 알림(`lib/nearbyPartners/rules.ts`)이
   * 이 업체를 알릴 수 있는지에 쓴다. 이 필드를 모르는 서버(배포 전)에서는 모든 업체가 대상 밖이다.
   */
  nearbyAlert?: boolean
}

export interface TreeNode {
  name: string
  children: TreeChild[]
}

export interface TreeChild {
  id: string
  name: string
  /**
   * 전공이 나뉜 학부처럼 한 단계 더 들어가는 경우에만 채운다.
   * 이 값이 있으면 노드 자신은 구독 단위가 아니라 펼치기용 묶음이다.
   */
  children?: TreeChild[]
}

export interface NewsAttachment {
  name: string
  url: string
}

export interface NewsItem {
  id: string
  category: CategoryKey
  title: string
  preview: string
  source: string
  sourceId: string
  /** 'YYYY.MM.DD' 형식. */
  date: string
  /** 원문 게시글 URL. 스크래퍼가 채운다. 없으면 상세 화면이 홈페이지로 폴백한다. */
  link?: string
  /**
   * 아래 2개는 스크래퍼를 --detail 로 돌렸을 때만 채워진다(학교 홈페이지 조회수는 받지 않는다, 10-08).
   * 본문이 이미지 한 장뿐인 공지가 흔해서 이미지 URL 을 따로 들고 있는다.
   */
  images?: string[]
  attachments?: NewsAttachment[]
  /** 원 게시판에서 상단 고정된 글. 예전 서버 응답엔 없어 false 로 채운다. */
  pinned?: boolean
}

/**
 * `hongikon-be`의 `ReportService.CATEGORIES`와 값이 일치한다(2026-08-21 확인, `../../hongikon-be`).
 */
export type ReportCategory = 'EVENT' | 'PERFORMANCE' | 'FOOD_TRUCK' | 'BOOTH' | 'CONSTRUCTION' | 'ETC'

/**
 * 제보 상태. 새 제보는 `PENDING`(운영진 검토 대기)으로 저장되고, 관리자 화면(`/admin`)에서
 * 승인하면 `ACTIVE` 가 돼 지도에 뜬다. `REJECTED`(반려), `HIDDEN`(신고 누적 3회 자동 숨김 또는
 * 관리자 숨김), `DELETED`(관리자 삭제). 지도 목록(`GET /reports`)에는 `ACTIVE` 만 온다.
 */
export type ReportStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'HIDDEN' | 'DELETED'

/**
 * 신고 사유. `hongikon-be`의 `ReportService.FLAG_REASONS`와 값이 일치한다.
 */
export type ReportFlagReason = 'FALSE_INFO' | 'SPAM' | 'INAPPROPRIATE' | 'PRIVACY' | 'ETC'

/** 제보의 추가 핀 하나. 일정·내용은 제보를 같이 쓴다. */
export interface ReportExtraPlace {
  subtitle: string | null
  buildingId: number | null
  floor: number | null
  lat: number
  lng: number
  placeLabel: string | null
}

/**
 * 지도의 한 지점에 남긴 실시간 제보. `POST /reports`·`GET /reports` 응답 형태를 따른다.
 * `startsAt` / `endsAt` / `createdAt`은 서버가 UTC로 내려주는 ISO-8601 문자열이다.
 */
export interface Report {
  id: number
  /** 건물 밖 제보는 null. */
  buildingId: number | null
  /** 층 미지정 제보는 null. */
  floor: number | null
  lat: number
  lng: number
  category: ReportCategory
  /** `category` 가 `ETC` 일 때, '무슨 일인가요?' 칩에서 직접 입력한 라벨(서버 최대 50자). */
  customCategoryLabel?: string
  /** 장소 설명(작성자가 고칠 수 있는 "제4공학관(T동) 근처" 등, 60자). 없으면(예전 제보·서버) 좌표로 가까운 건물을 보여 준다. */
  placeLabel?: string | null
  /** 대표 장소의 소제목(20자). 핀이 여러 개일 때 쓴다. 이 기능 전 서버는 없음. */
  placeSubtitle?: string | null
  /** 대표 장소 밖에 더 꽂은 핀(최대 4개). 이 기능 전 서버는 없음. */
  extraPlaces?: ReportExtraPlace[]
  title: string
  content: string | null
  /**
   * 작성자 이름. 앱 닉네임 기능 이후 서버는 `authorDisplayName` 과 같은 값(가린 이름)을 싣는다.
   * 그 전 서버는 카카오/Apple 닉네임 원문을 실으므로 화면에 직접 쓰지 말고 `reportAuthorName` 을 거친다.
   */
  authorNickname: string
  /** 다른 사람에게 보일 작성자 이름(앱 닉네임 또는 가린 로그인 닉네임). 앱 닉네임 기능 전 서버는 없음. */
  authorDisplayName?: string
  /** 운영진이 인증한 공식 계정(학생회 등)이 올린 제보면 true — 작성자 이름 옆에 공식 배지. 이 기능 전 서버는 없음. */
  authorOfficial?: boolean
  /**
   * 첨부 사진 보기 URL(S3 presigned GET, 약 1시간 유효). 사진이 없거나, 사진 기능이
   * 배포되기 전 서버면 null/없음. 만료되면 이미지 로드가 실패하니 화면은 실패 시 숨긴다.
   */
  imageUrl?: string | null
  /**
   * 첨부 사진 보기 URL 들(최대 3장, 등록 순서, presigned GET 약 1시간). 사진이 없으면 `[]`.
   * 여러 장 기능 전 서버는 필드 자체가 없다 — 화면은 `reportImageUrls` 로 `imageUrl` 과 함께 읽는다.
   */
  imageUrls?: string[]
  /** 요청자 본인 작성 여부. 서버가 JWT의 userId로 계산해 내려준다. */
  isMine: boolean
  /**
   * 작성자 식별값(서버가 사용자 id 로 만든 불투명한 해시, id 가 아님). "이 사용자의 제보 숨기기"에 쓴다.
   * 이 기능 전 서버는 없음 — 그때는 숨기기 메뉴를 보이지 않는다(`src/lib/hiddenAuthors.ts`).
   */
  authorKey?: string | null
  /** 시작 시각(UTC). 미리 올린 예정 제보는 미래일 수 있다 — `include=upcoming` 목록에서만 시작 전 제보가 온다. */
  startsAt: string
  endsAt: string
  /**
   * 여러 날 제보의 날짜별 운영 시간(한국 시간, 날마다 다를 수 있음, 쉬는 날은 없음, 11-08). 없으면 한 번짜리.
   * 이때 startsAt 은 첫날 시작, endsAt 은 마지막 날 끝이고 지도에는 기간 내내 있다(`reportPhase`). 이 기능 전 서버는 없음.
   */
  days?: ReportDayHours[] | null
  status: ReportStatus
  createdAt: string
  /** 작성자가 마지막으로 고친 시각(서버 UTC, 11-09). 고친 적 없으면 null·없음 — 시트에 '수정됨'. */
  editedAt?: string | null
}

/**
 * `GET /reports` 목록 항목(`ReportSummaryResponse`). `status`는 내려오지 않는다 — 목록 조회는 서버가 이미
 * 살아있는(ACTIVE, live) 제보만 쿼리해 돌려주므로 상태를 따로 알려줄 필요가 없다.
 */
export type ReportListItem = Omit<Report, 'content' | 'status'> & {
  /** 본문(최대 2000자). 2026-10-06 전 서버는 목록에 본문을 싣지 않아 없음 — 시트에서 본문 줄을 숨긴다. */
  content?: string | null
  /**
   * 공개 댓글 수(`GET /reports` 목록에서만, 서버가 한 번에 세어 준다). 댓글 기능 전 서버는 없음 —
   * 시트는 댓글 목록을 받아 본 뒤 그 수(`totalElements`)를 쓴다.
   */
  commentCount?: number | null
  /**
   * 커뮤니티(🔥·관심·조회) 필드 — hongikon-be `feat/report-community`. 그 전 서버는 없음 → 각 기능을 숨긴다.
   * fireCount: 🔥 총 수, recentFireCount: 최근 60분 🔥 수, hot: 최근 60분 🔥 5개 이상(서버 설정값).
   */
  fireCount?: number
  recentFireCount?: number
  hot?: boolean
  /** 내가 🔥 를 눌렀는지(게스트는 false). */
  firedByMe?: boolean
  /** 관심 제보로 등록했는지(게스트는 false). */
  followedByMe?: boolean
  /** 조회 수(하루 한 번씩 센 익명 집계). */
  viewCount?: number
  /** 내 제보일 때만: 이 제보 알림(댓글·🔥 기념) 받는지. 남의 제보·구서버는 null/없음. */
  notifyEnabled?: boolean | null
}

/**
 * 제보 댓글(`GET /reports/{id}/comments` 의 항목, hongikon-be `CommentResponse`).
 * 작성자는 표시 이름과 불투명한 `authorKey` 만 온다(사용자 id 는 오지 않음). 시각은 존 없는 UTC(`parseServerTime`).
 */
export interface ReportComment {
  id: number
  reportId: number
  /** 답글이면 최상위 댓글 id(답글은 한 단계만), 최상위 댓글이면 null. 답글 기능 전 서버는 없음. */
  parentId?: number | null
  /** 지웠거나(DELETED) 숨겼지만 답글이 남아 자리만 보이는 댓글이면 그 상태 — 이때 내용·작성자는 null. */
  placeholder?: 'DELETED' | 'HIDDEN' | null
  content: string | null
  /** 앱 닉네임 또는 가린 로그인 닉네임(서버가 가려서 준다). 자리 표시면 null. */
  authorDisplayName: string | null
  /** 운영진이 인증한 공식 계정(학생회 등)의 댓글이면 true — 이름 옆에 공식 배지. 이 기능 전 서버는 없음. */
  authorOfficial?: boolean
  /** "이 사용자 숨기기"용 — 제보의 `authorKey` 와 같은 값. 서버 키가 없거나 자리 표시면 null. */
  authorKey: string | null
  isMine: boolean
  createdAt: string
  /** 최상위 댓글에만: 공개 답글 앞쪽 최대 3개(오래된 순). */
  replies?: ReportComment[] | null
  /** 최상위 댓글에만: 공개 답글 수. */
  replyCount?: number
  /** 👍 수. 댓글 좋아요 기능 전 서버는 없음 → 👍 버튼을 숨긴다. */
  likeCount?: number
  /** 내가 👍 를 눌렀는지(게스트는 false). */
  likedByMe?: boolean
  /** 내가 신고한 댓글인지(게스트·자리 표시는 false). 이 필드 전 서버는 없음 → 이번 창에서 신고한 것만 "신고함"으로 보인다. */
  flaggedByMe?: boolean
}

/** `GET /reports/{id}/comments` 응답. 페이지 단위는 최상위 댓글. */
export interface ReportCommentPage {
  content: ReportComment[]
  page: number
  size: number
  /** 최상위 댓글 수(자리 표시 포함). */
  totalElements: number
  totalPages: number
  hasNext: boolean
  /** 답글을 포함한 공개 댓글 수("댓글 N"). 답글 기능 전 서버는 없음 → totalElements 를 쓴다. */
  commentCount?: number
}

/** `POST /reports/{id}/comments/{commentId}/flags` 응답. hidden: 이번 신고로 자동 숨김됐는지. */
export interface ReportCommentFlagResult {
  flagCount: number
  hidden: boolean
}

/** `POST /reports` 요청 바디. */
export interface CreateReportInput {
  /** 대표 핀 소제목. 추가 핀이 있을 때만 보낸다. */
  placeSubtitle?: string
  extraPlaces?: {
    subtitle?: string
    buildingId?: number
    floor?: number
    lat: number
    lng: number
    placeLabel?: string
  }[]
  /**
   * 서버 `buildings.id`. 앱 건물 이름은 `getServerBuildingId` 로 바꾼다. 캠퍼스 밖(홍대 생활권) 제보는 건물이 없어 보내지 않는다 —
   * 그때는 floor 도 보내지 않고 placeLabel 이 필수다(10-27).
   */
  buildingId?: number
  /** 건물이 있을 때 필수. 지하는 음수(B1 = -1). */
  floor?: number
  lat: number
  lng: number
  category: ReportCategory
  /** `category` 가 `ETC` 일 때, 직접 입력한 라벨. `Report.customCategoryLabel` 참고. */
  customCategoryLabel?: string
  /** 장소 설명(선택, 60자). 구버전 서버는 무시한다. */
  placeLabel?: string
  title: string
  content?: string
  /** `uploadReportImage` 가 돌려준 S3 키들(최대 3장, 표시 순서). 사진이 없으면 생략. */
  imageKeys?: string[]
  /**
   * 첫 번째 사진 키. 사진 1장만 받는 구버전 서버 대비로 `imageKeys[0]` 을 함께 보낸다
   * (새 서버는 `imageKeys` 가 있으면 이 값을 무시한다).
   */
  imageKey?: string
  /** UTC ISO. 지금 ~ 14일 안(예정 제보). 서버 규칙은 `utils/reportSchedule.ts` 참고. */
  startsAt: string
  /** UTC ISO. 시작보다 뒤, 최대 7일(여러 날 행사). */
  endsAt: string
  /** 여러 날 제보의 날짜별 운영 시간(한국 시간). 첫날 start·마지막 날 end 가 startsAt·endsAt 과 같아야 한다. 구버전 서버는 무시한다. */
  days?: ReportDayHours[]
}

/** `POST /reports/{id}/flags` 요청 바디. */
export interface CreateReportFlagInput {
  reason: ReportFlagReason
}

/**
 * `POST /reports/{id}/flags` 응답. 새 서버(BE #28)는 누적 신고 수를 숨기고 `{ flagged: true }` 만 준다.
 * 예전 서버는 `flagCount`. 앱은 응답 값을 쓰지 않는다.
 */
export interface ReportFlagResult {
  flagged?: boolean
  flagCount?: number
}

/**
 * 푸시 알림의 `data` payload. 모두 백엔드 발송부와 맞춰 두었다.
 * - NEWS: `NewsPushDispatcher` — `{type: "NEWS", newsId}`
 * - REPORT_STATUS: `ReportPushDispatcher` — 내 제보가 승인(ACTIVE)·반려(REJECTED)됐을 때 작성자에게
 * - REPORT_NEW: `ReportPushDispatcher` — 새 제보가 처음 지도에 올라갔을 때 새 제보 알림을 켠 유저에게
 * - ADMIN_*: `AdminAlertDispatcher` — 관리자에게만. 새 제보 승인 대기·새 문의·신고 누적 자동 숨김.
 *   제목은 "[관리] …", Android 채널 `admin`. 몰리면 서버가 2분에 한 번 묶어 `count` 에 건수를 담는다(id 는 마지막 건).
 *
 * - NEARBY_PARTNER: 서버 푸시가 아니라 기기가 예약한 로컬 알림(근처 제휴 알림, `lib/nearbyPartners/background.ts`) — `{type, partnerId}`.
 *
 * 제목·본문은 서버가 채워 보내고, `type`으로 알림을 구분해 탭했을 때 다른 화면으로 라우팅한다
 * (`src/utils/notificationRouting.ts`, `src/lib/pushNotifications.ts`).
 */
export type PushNotificationData =
  | {
      type: 'NEARBY_PARTNER'
      /** 지도 데이터의 업체 id(code). 여러 곳이면 이름을 앞세운 곳(가장 오래 머문·가까운 곳). */
      partnerId: string
      /** 알림을 만든 순간 함께 잡힌 업체들(앞세운 곳부터, 그다음 가까운 순). 2곳 이상이면 탭하면 목록을 띄운다. 좌표는 없다. */
      partnerIds?: string[]
    }
  | {
      type: 'NEWS'
      /**
       * 백엔드 소식 id. 서버는 숫자로 보내고, 로컬 표본(`pushNotificationSamples.ts`)은 문자열 id를 쓴다.
       * 탭하면 `NewsDetail`에 id만 넘겨 상세 API로 받는다.
       */
      newsId: number | string
    }
  | {
      type: 'REPORT_STATUS'
      reportId: number
      status: 'ACTIVE' | 'REJECTED'
    }
  | {
      type: 'REPORT_NEW'
      reportId: number
    }
  /**
   * 내 제보에 댓글, 또는 내 댓글에 답글이 달림(`ReportCommentPushDispatcher`, 같은 제보·댓글은 10분에 한 번).
   * 답글이면 commentId(최상위 댓글)가 함께 온다. 탭하면 지도에서 그 제보 시트를 연다.
   */
  | {
      type: 'REPORT_COMMENT'
      reportId: number
      commentId?: number
    }
  /** 내 제보의 🔥 가 10·50·100개를 넘음(`ReportFirePushDispatcher`). */
  | { type: 'REPORT_FIRE'; reportId: number; milestone?: number }
  /** 관심 제보 알림 — 시작(START)·곧 끝남(ENDING)·새 댓글 묶음(COMMENT). */
  | { type: 'REPORT_FOLLOW'; reportId: number; kind?: 'START' | 'ENDING' | 'COMMENT' }
  | { type: 'ADMIN_REPORT_PENDING'; reportId: number; count?: number }
  /** 승인 대기 리마인드(`AdminReportReminder`) — count: 30분 넘게 대기 중인 제보 수, oldestReportId: 가장 오래된 대기 제보 */
  | { type: 'ADMIN_REPORT_REMINDER'; oldestReportId: number; count?: number }
  | { type: 'ADMIN_REPORT_FLAGGED'; reportId: number; count?: number }
  | { type: 'ADMIN_FEEDBACK'; feedbackId: number; count?: number }
  /** 정지·위반 삭제 이력이 있던 계정으로 다시 가입함(관리자 알림). userId: 새로 가입한 회원 id. */
  | { type: 'ADMIN_MEMBER_REJOINED'; userId: number; count?: number }
  /**
   * 댓글 신고(관리자 알림) — 마지막 검토 뒤 첫 신고, 또는 신고 누적 자동 숨김. 묶음이면 id 는 마지막 건.
   * 탭하면 관리 탭의 "신고 댓글"을 연다.
   */
  | { type: 'ADMIN_COMMENT_FLAGGED'; reportId: number; commentId?: number; count?: number }
  /**
   * 내 댓글이 운영 정책에 따라 숨겨지거나(HIDDEN) 삭제됨(DELETED) — 사유와 14일 이의 제기 안내는 알림 본문에 있다(이용약관 제10조).
   * 탭하면 지도에서 그 제보 시트를 연다.
   */
  | { type: 'COMMENT_MODERATED'; reportId: number; commentId?: number; status?: 'HIDDEN' | 'DELETED' }
  /**
   * 내 게시판 글·댓글이 운영 정책에 따라 숨겨지거나 삭제됨(서버 PostModerationPushDispatcher) — 사유·이의 제기 안내는 본문에.
   * 탭하면 커뮤니티 탭을 연다.
   */
  | { type: 'POST_MODERATED'; postId: number; commentId?: number; status?: 'HIDDEN' | 'DELETED' }
  /** 내 계정 이용 제한·해제(`AccountStatusPushDispatcher`). 사유는 알림 본문에 있다. 탭하면 설정(정지 안내)을 연다. */
  | { type: 'ACCOUNT_SUSPENDED' }
  | { type: 'ACCOUNT_UNSUSPENDED' }

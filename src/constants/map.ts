/**
 * 지도 페이지(map.html)를 호스팅하는 주소. iOS WKWebView는 인라인 HTML을
 * baseUrl과 함께 넣어도 실제 요청 origin이 비어, 도메인 기반인 네이버 지도
 * 인증이 항상 실패한다(2026-08-10 확인). 그래서 실제 도메인에서 정적으로
 * 서빙하고 원격 URL로 불러온다. scripts/generate-map-html.ts로 생성해
 * 이 주소(Netlify)에 배포한 것과 항상 같은 내용이어야 한다.
 */
export const MAP_PAGE_URL = 'https://hongmap12.netlify.app/map.html'

/**
 * 캠퍼스 중심. 지도 초기 위치이자 "캠퍼스로 돌아가기"·제휴 마커 화면 맞춤의 기준점이다.
 * 사용자가 지정한 좌표(10-02) — 처음 켰을 때 제4공학관 T동 일대가 화면 가운데 오게.
 */
export const CAMPUS_CENTER = { lat: 37.5501449860568, lng: 126.92477617414234 } as const

/** 지도 초기 줌 레벨. 캠퍼스 전체가 한 화면에 들어온다. */
export const DEFAULT_ZOOM = 17

/** 건물·제휴·편의시설·제보 하나를 눌러(또는 검색해) 볼 때의 확대 수준. 어디를 눌러도 같은 배율로 보이게 하나로 고정한다(10-03 요청). 10-07: 도착 뒤 한 단계 더 들어가 19.  */
export const FOCUS_ZOOM = 19

/**
 * 캠퍼스 근처로 치는 제휴 지점 반경(m). 이 밖의 지점(구로·강남·성수·방화·은평 등)은 지도 기본 범위 밖이라
 * "지도에 안 보이는 N곳" 안내로 따로 알린다.
 */
export const PARTNER_FOCUS_RADIUS_METERS = 2000

/**
 * 제휴 마커 아이콘 배지의 한 변(px). 네이버 기본 지도 라벨처럼
 * 배지(위) + 상호명(아래)으로 쌓는다.
 * 미터가 아니라 화면 픽셀이라, 줌을 아무리 당기고 밀어도 같은 크기로 보인다.
 */
export const PARTNER_BADGE_SIZE_PX = 26

/** 선택된 업체의 배지 한 변(px). 살짝만 키워 어느 것을 골랐는지 알린다. */
export const PARTNER_BADGE_SIZE_SELECTED_PX = 30

/**
 * 건물 핀의 가로 폭(px). 물방울 모양이라 세로는 이 값의 1.32배가 된다.
 * 제휴 배지(둥근 사각형)와 모양을 다르게 둬, 둘을 같이 켜 놔도 섞이지 않는다.
 * 제휴 배지처럼 미터가 아니라 화면 픽셀이라 줌과 무관하게 같은 크기로 보인다.
 */
export const BUILDING_PIN_WIDTH_PX = 22

/** 선택된 건물의 핀 폭(px). 어느 것을 골랐는지 알리는 정도로만 키운다. */
export const BUILDING_PIN_WIDTH_SELECTED_PX = 27

/**
 * 마커를 누른 직후 이 시간(ms) 안에 들어온 지도 배경 클릭은 무시한다.
 * 네이버 지도는 마커 클릭이 지도 클릭으로도 전달되는 경우가 있어,
 * 제휴 마커를 눌렀는데 건물 배너가 같이 뜨는 것을 막는다.
 */
export const MARKER_CLICK_GUARD_MS = 350

/**
 * 제휴 마커 배지 중심끼리 이 거리(화면 px) 안이면 "겹친 것"으로 본다.
 * 홍대 골목처럼 가게가 촘촘한 곳은 실거리 10~20m가 흔한 줌 레벨에서
 * 배지 하나 폭(px)보다 가깝게 찍혀, 위에 그려진 마커가 아래 것의
 * 탭을 계속 가로챈다. 그런 겹침을 감지해 같은 자리를 다시 누를 때마다
 * 겹친 업체를 순서대로 보여주는 데 쓴다(`selectPartner` 참고).
 */
export const PARTNER_OVERLAP_CYCLE_PX = 40

/**
 * 제휴 업체끼리 이 거리(m) 안이면 "같은 건물"로 보고 지도에 핀 하나(업체 수 배지)로 묶는다.
 * 줌과 상관없이 같은 기준이라, 확대해도 같은 건물 가게가 한 핀으로 남는다.
 * 데이터상 같은 건물 업체는 좌표가 같거나 몇 m 안이다(`groupPartnersByBuilding`).
 */
export const PARTNER_SAME_BUILDING_METERS = 15

/**
 * 지도를 끌어 옮길 수 있는 범위 — 캠퍼스 중심에서 동서남북 이 거리(m)까지(홍대·합정·상수·신촌 일대).
 * 그 밖으로 끌면 범위 안으로 돌아온다. 캠퍼스 앱이라 서울 전체를 볼 일이 없고, 엉뚱한 곳으로 가 헤매지 않게 한다(10-05 요청).
 * 제휴 화면 맞춤 반경(PARTNER_FOCUS_RADIUS_METERS)보다 넉넉해야 근처 제휴 마커가 잘리지 않는다.
 */
export const CAMPUS_VIEW_RADIUS_METERS = 2500

/** 이보다 멀리 축소하지 못한다. 기본 17, 14면 캠퍼스 일대 몇 km 가 한 화면에 든다. */
export const MAP_MIN_ZOOM = 14

/**
 * 캠퍼스에서 먼 제휴 지점(PARTNER_FOCUS_RADIUS_METERS 밖 — 구로·강남·성수 등)은 제휴 업체 검색으로 골랐을 때만
 * 그 자리로 옮기고, 그동안은 그 지점 둘레 이 거리(m) 안만 볼 수 있다. 시트를 닫으면 캠퍼스로 돌아온다.
 */
export const FAR_PARTNER_VIEW_RADIUS_METERS = 500

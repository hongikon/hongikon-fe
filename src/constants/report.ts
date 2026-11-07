import type { ReportFlagReason } from '../types'

/**
 * 지도를 이만큼 길게 누르면 제보 작성이 열린다.
 *
 * 짧으면 지도를 탭해 건물 배너를 볼 때마다 작성창이 튀어나오고, 길면 눌러도
 * 반응이 없는 것으로 느껴진다. 1.5초는 그 사이에서 고른 값이다.
 */
export const REPORT_LONG_PRESS_MS = 1500

/**
 * 길게 누르는 동안 손가락이 이만큼(px) 넘게 움직이면 취소한다.
 * 지도를 끌어 옮기려던 동작이 제보 작성으로 오인되는 것을 막는다.
 */
export const REPORT_LONG_PRESS_MOVE_TOLERANCE_PX = 10

/** `docs/api/report-api-spec.md` §4.1 기준 상한. 서버 검증과 같은 값을 쓴다. */
export const REPORT_TITLE_MAX_LENGTH = 100
export const REPORT_CONTENT_MAX_LENGTH = 2000

/** '무슨 일인가요?' 에서 직접 입력하는 카테고리 라벨의 최대 길이. 칩 한 줄에 들어가야 해 짧게 잡는다. */
export const REPORT_CUSTOM_CATEGORY_MAX_LENGTH = 12

/**
 * 제보가 지도에 남아 있는 시간 선택지(시간 단위).
 *
 * `docs/api/report-api-spec.md` §3-4 "`ends_at` 상한"은 아직 서버와 확정되지 않았다.
 * 여기 최댓값(6시간)이 앱이 보내는 사실상의 상한이며, 확정되면 이 배열과
 * 스펙 문서를 함께 고친다. 상한이 없으면 끝난 제보가 지도를 덮는다.
 */
export const REPORT_DURATION_OPTIONS_HOURS: readonly number[] = [1, 2, 3, 6]

/** 작성창을 열었을 때 미리 골라져 있는 지속 시간. */
export const REPORT_DEFAULT_DURATION_HOURS = 2

/**
 * 학교 건물이 없는 곳(캠퍼스 밖) 제보를 받는 거리(캠퍼스 중심에서, m). 서버 `report.off-campus-max-distance-meters` 와 같고,
 * 지도를 옮길 수 있는 범위(CAMPUS_VIEW_RADIUS_METERS)와도 같다 — 홍대입구·합정·상수·연남 등 홍대 생활권(10-27).
 */
export const REPORT_OFF_CAMPUS_MAX_METERS = 2500

/**
 * 제보 신고 사유(`POST /reports/{id}/flags` 의 reason). 서버 `ReportService.FLAG_REASONS` 와 같다.
 * PRIVACY 는 서버에 나중에 추가됐다 — 구버전 서버가 400 을 주면 ETC 로 다시 보낸다(ReportSheet).
 */
export const REPORT_FLAG_REASONS: readonly { value: ReportFlagReason; label: string }[] = [
  { value: 'FALSE_INFO', label: '허위 정보' },
  { value: 'SPAM', label: '스팸·광고' },
  { value: 'INAPPROPRIATE', label: '욕설·혐오' },
  { value: 'PRIVACY', label: '개인정보 노출' },
  { value: 'ETC', label: '기타' },
]

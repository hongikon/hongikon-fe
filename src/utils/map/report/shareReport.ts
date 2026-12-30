import { shareLink, type ShareResult } from '../../common/share'
import type { Building, ReportListItem } from '../../../types'
import { formatFloor } from '../../common/floors'
import { haversineMeters } from '../../common/geo'
import { formatReportSchedule } from './reportSchedule'
import { nearPlaceText } from './nearPlace'
import { insidePlaceText } from './insidePlace'

/** 공유 링크. 웹판(hongikon.com)의 `/r/{id}` 가 지도를 열고 그 제보 시트를 띄운다(App.tsx `sharedReportIdFromPath`). */
export const SHARE_ORIGIN = 'https://hongikon.com'

export function reportShareUrl(reportId: number): string {
  return `${SHARE_ORIGIN}/r/${reportId}`
}

/**
 * 제보 좌표에서 가장 가까운 건물 이름(150m 안). 목록 응답엔 건물 이름이 없어 지도 데이터의 건물(`buildings`)로 찾는다.
 * 지도 데이터를 아직 못 받았으면(빈 배열) null.
 */
export function nearestBuildingName(lat: number, lng: number, buildings: readonly Building[]): string | null {
  let best: { name: string; d: number } | null = null
  for (const b of buildings) {
    const d = haversineMeters(lat, lng, b.lat, b.lng)
    if (!best || d < best.d) best = { name: b.name, d }
  }
  return best && best.d <= 150 ? best.name : null
}

export function reportPlaceText(
  report: Pick<ReportListItem, 'lat' | 'lng' | 'floor' | 'placeLabel' | 'buildingId'>,
  buildings: readonly Building[],
): string {
  // 건물은 있는데 층이 없으면 근처 제보 — 건물명을 함께 보여 준다.
  if (report.buildingId != null && report.floor == null) {
    const near = buildings.find((b) => b.id === report.buildingId)
    if (near) return nearPlaceText(near.name, report.placeLabel, near.shortName)
  }
  // 건물 안 제보는 '건물 층 · 설명'. 설명에 이미 적힌 건물 이름·층은 되풀이하지 않는다.
  const inside = report.buildingId != null ? buildings.find((b) => b.id === report.buildingId) : undefined
  if (inside && typeof report.floor === 'number') {
    return insidePlaceText(inside, report.floor, report.placeLabel)
  }
  // 작성자가 적은(또는 앱이 채운) 장소 설명이 있으면 그대로 쓴다.
  if (report.placeLabel && report.placeLabel.trim()) return report.placeLabel.trim()
  const building = nearestBuildingName(report.lat, report.lng, buildings)
  const floor = typeof report.floor === 'number' ? formatFloor(report.floor) : null
  if (building) return floor ? `${building} ${floor}` : building
  return '홍익대학교 서울캠퍼스'
}

/**
 * 공유 문구: 제목, 시간(KST), 장소, 링크. 머리표('[홍익온]')는 11-22 에 뺐다 — 링크 미리보기 카드
 * (`netlify/edge-functions/report-preview.ts`)가 홍익온 이름과 그림을 보여 준다.
 */
export function reportShareMessage(report: ReportListItem, buildings: readonly Building[]): string {
  return [
    report.title,
    `일시: ${formatReportSchedule(report)}`,
    `장소: ${reportPlaceText(report, buildings)}${report.extraPlaces?.length ? ` 외 ${report.extraPlaces.length}곳` : ''}`,
    reportShareUrl(report.id),
  ].join('\n')
}

/** 제보 공유(OS 공유 창, 웹은 공유 창 또는 복사). 결과: 'shared' | 'copied' | 'dismissed' | 'failed'. */
export function shareReport(report: ReportListItem, buildings: readonly Building[]): Promise<ShareResult> {
  return shareLink({
    title: report.title,
    message: reportShareMessage(report, buildings),
    url: reportShareUrl(report.id),
    dialogTitle: '제보 공유하기',
  })
}

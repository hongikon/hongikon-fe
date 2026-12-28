/**
 * 건물 근처(층 없음) 제보의 장소 문구 — 서버 알림(Report.placeName)과 같은 규칙.
 * "운동장(홍문관 R동 근처)". 장소 설명에 건물명이 이미 있으면 그대로, 없으면 "홍문관 R동 근처".
 */
export function nearPlaceText(shownName: string, placeLabel: string | null | undefined, shortName?: string | null): string {
  const label = placeLabel?.trim()
  if (!label) return `${shownName} 근처`
  return label.includes(shownName) || (!!shortName && label.includes(shortName)) ? label : `${label}(${shownName} 근처)`
}

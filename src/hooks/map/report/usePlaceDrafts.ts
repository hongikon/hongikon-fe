import { useRef, useState } from 'react'
import { getServerBuildingId } from '../../../apis/buildings'
import type { Building, CreateReportInput } from '../../../types'
import { resolvePlaceDraft, syncDrafts, type ReportPin, type ReportPlaceDraft } from '../../../utils/map/report/reportPlaceDraft'

/** 작성·수정창이 함께 쓰는 추가 핀 목록. */
export function usePlaceDrafts() {
  const [placeSubtitle, setPlaceSubtitle] = useState('')
  const [extraPlaces, setExtraPlaces] = useState<ReportPlaceDraft[]>([])
  const nextKey = useRef(0)
  const newDraft = (draft: Omit<ReportPlaceDraft, 'key'>) => ({ ...draft, key: nextKey.current++ })
  return {
    placeSubtitle,
    setPlaceSubtitle,
    extraPlaces,
    addPlace: (at: { lat: number; lng: number; buildingName: string | null }) =>
      setExtraPlaces((prev) => [
        ...prev,
        newDraft({ lat: at.lat, lng: at.lng, buildingName: at.buildingName, subtitle: '', floor: 1, placeLabel: null }),
      ]),
    updatePlace: (key: number, patch: Partial<ReportPlaceDraft>) =>
      setExtraPlaces((prev) => prev.map((place) => (place.key === key ? { ...place, ...patch } : place))),
    /** 그 핀과 0번(대표)의 자리를 바꾼다. */
    promotePlace: (key: number) =>
      setExtraPlaces((prev) => {
        const at = prev.findIndex((place) => place.key === key)
        if (at <= 0) return prev
        const next = [...prev]
        ;[next[0], next[at]] = [next[at], next[0]]
        return next
      }),
    syncPins: (pins: readonly ReportPin[]) => setExtraPlaces((prev) => syncDrafts(prev, pins)),
    removePlace: (key: number) => setExtraPlaces((prev) => prev.filter((place) => place.key !== key)),
    loadPlaces: (subtitle: string, drafts: Omit<ReportPlaceDraft, 'key'>[]) => {
      setPlaceSubtitle(subtitle)
      setExtraPlaces(drafts.map(newDraft))
    },
  }
}

/** 추가 핀을 서버에 보낼 값으로 바꾼다. */
export async function toPlaceRequests(
  drafts: readonly ReportPlaceDraft[],
  buildings: readonly Building[],
): Promise<NonNullable<CreateReportInput['extraPlaces']>> {
  const requests: NonNullable<CreateReportInput['extraPlaces']> = []
  for (const draft of drafts) {
    const place = resolvePlaceDraft(draft, buildings)
    const id = place.building ? place.building.id ?? (await getServerBuildingId(place.building.name)) : undefined
    if (id === null) throw new Error('추가한 장소의 건물은 아직 제보를 받을 수 없어요. 위치를 옮겨 주세요.')
    requests.push({
      subtitle: draft.subtitle.trim() || undefined,
      buildingId: id,
      floor: place.floor,
      lat: draft.lat,
      lng: draft.lng,
      placeLabel: place.shownPlace.trim() || undefined,
    })
  }
  return requests
}

import { useEffect, useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { updateReport, uploadReportImage } from '../../../apis/reports'
import { useAuth } from '../../../contexts/AuthContext'
import * as haptics from '../../../lib/haptics'
import { useMapData } from '../../../lib/mapData'
import type { Report, ReportCategory, ReportListItem } from '../../../types'
import { acceptEditPhotos, initialEditPhotos, saveErrorMessage, type PhotoItem } from '../../../utils/map/report/reportEdit'
import type { ReportDayHours } from '../../../utils/map/report/reportSchedule'
import { REPORT_MAX_IMAGES } from '../../../utils/map/report/reports'
import { parseServerTime } from '../../../utils/common/serverTime'
import { resolvePlaceDraft, type ReportPin } from '../../../utils/map/report/reportPlaceDraft'
import { toPlaceRequests, usePlaceDrafts } from './usePlaceDrafts'

/**
 * 내 제보 고치기 창의 입력값과 동작. 열 때(닫힘 → 열림, 또는 다른 제보)만 그 제보 값으로 새로 채우고,
 * 저장하면 새 사진을 올린 뒤 `PATCH` 로 보낸다.
 */
export function useReportEditForm(report: ReportListItem | null, onSaved: (report: Report) => void) {
  const { accessToken } = useAuth()
  const { buildings } = useMapData()
  const [category, setCategory] = useState<ReportCategory>('EVENT')
  const [customLabel, setCustomLabel] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [schedule, setSchedule] = useState<{ startsAt: string; endsAt: string; days?: ReportDayHours[] | null }>({
    startsAt: '',
    endsAt: '',
  })
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const places = usePlaceDrafts()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 열 때(닫힘 → 열림, 또는 다른 제보)만 새로 채운다. 시트는 1분마다 다시 그려 report 객체가 새로 오는데, 그때마다 채우면
  // 쓰던 내용이 지워진다.
  const openId = report?.id ?? null
  useEffect(() => {
    if (!report) return
    setCategory(report.category)
    setCustomLabel(report.customCategoryLabel ?? '')
    setTitle(report.title)
    setContent(report.content ?? '')
    setPhotos(initialEditPhotos(report, REPORT_MAX_IMAGES))
    setSchedule({ startsAt: report.startsAt, endsAt: report.endsAt, days: report.days ?? null })
    setScheduleOpen(false)
    // 목록 0번이 대표 핀이다.
    const inBuilding = report.buildingId != null
    places.loadPlaces(
      '',
      [
        {
          buildingId: report.buildingId,
          lat: report.lat,
          lng: report.lng,
          subtitle: report.placeSubtitle,
          floor: report.floor,
          placeLabel: report.placeLabel ?? '',
          origin: { inBuilding },
        },
        ...(report.extraPlaces ?? []).map((place) => ({ ...place, origin: undefined })),
      ].map(({ buildingId, ...place }) => ({
        lat: place.lat,
        lng: place.lng,
        buildingName: buildings.find((b) => b.id !== undefined && b.id === buildingId)?.name ?? null,
        subtitle: place.subtitle ?? '',
        floor: place.floor ?? 1,
        noFloor: place.origin ? place.floor == null : undefined,
        placeLabel: place.placeLabel,
        origin: place.origin,
      })),
    )
    setSaving(false)
    setError(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId])

  const trimmedTitle = title.trim()
  const isEtc = category === 'ETC'
  const problem =
    trimmedTitle.length === 0
      ? '제목을 입력해 주세요.'
      : places.extraPlaces.map((place) => resolvePlaceDraft(place, buildings).problem).find(Boolean) ?? null
  const startMs = parseServerTime(schedule.startsAt)
  const endMs = parseServerTime(schedule.endsAt)

  const pickPhotos = async () => {
    setError(null)
    const remaining = REPORT_MAX_IMAGES - photos.length
    if (remaining <= 0) return
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: false,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        ...(remaining > 1 ? { allowsMultipleSelection: true, selectionLimit: remaining, orderedSelection: true } : {}),
      })
      if (result.canceled) return
      const { accepted, rejected } = acceptEditPhotos(result.assets, remaining)
      if (accepted.length) setPhotos((prev) => [...prev, ...accepted].slice(0, REPORT_MAX_IMAGES))
      if (rejected) setError(`JPEG·PNG 이고 5MB 이하인 사진만 붙일 수 있어 ${rejected}장은 뺐어요.`)
    } catch {
      setError('사진을 불러오지 못했어요.')
    }
  }

  const save = async () => {
    if (!report || saving || problem || !accessToken) return
    setSaving(true)
    setError(null)
    try {
      const imageKeys: string[] = []
      for (const photo of photos) {
        if (photo.kind === 'new') imageKeys.push(await uploadReportImage(photo.picked, accessToken))
      }
      const [main, ...extras] = places.extraPlaces
      // 옮기지 않은 원래 대표 핀은 좌표를 보내지 않는다. 옮겼거나 다른 핀이 대표가 됐으면 위치까지 보낸다.
      const moved = main.origin ? null : (await toPlaceRequests([main], buildings))[0]
      const place = moved
        ? { lat: moved.lat, lng: moved.lng, buildingId: moved.buildingId, floor: moved.floor, placeLabel: moved.placeLabel }
        : { floor: resolvePlaceDraft(main, buildings).floor, placeLabel: main.placeLabel?.trim() || undefined }
      // 원래 핀이 하나였고 더하지 않았으면 핀 목록은 보내지 않는다. 다 지웠으면 빈 목록을 보낸다.
      const sendPlaces = extras.length > 0 || !!report.extraPlaces?.length
      const extraPlaces = sendPlaces ? await toPlaceRequests(extras, buildings) : undefined
      const saved = await updateReport(
        report.id,
        {
          ...place,
          category,
          customCategoryLabel: isEtc && customLabel.trim() ? customLabel.trim() : undefined,
          title: trimmedTitle,
          content: content.trim() || undefined,
          // 서버는 남긴 사진을 앞에, 새 사진을 뒤에 둔다 — 화면도 같은 순서다(새 사진은 늘 뒤에 붙는다).
          keepImageIndexes: photos.flatMap((photo) => (photo.kind === 'existing' ? [photo.index] : [])),
          imageKeys: imageKeys.length ? imageKeys : undefined,
          startsAt: schedule.startsAt,
          endsAt: schedule.endsAt,
          ...(extraPlaces
            ? { extraPlaces, placeSubtitle: extraPlaces.length ? main.subtitle.trim() || undefined : undefined }
            : {}),
          ...(schedule.days && schedule.days.length >= 2 ? { days: schedule.days } : {}),
        },
        accessToken,
      )
      haptics.success()
      onSaved(saved)
    } catch (caught) {
      setError(saveErrorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return {
    category,
    setCategory,
    customLabel,
    setCustomLabel,
    title,
    setTitle,
    content,
    setContent,
    photos,
    setPhotos,
    schedule,
    setSchedule,
    scheduleOpen,
    setScheduleOpen,
    saving,
    error,
    isEtc,
    problem,
    startMs,
    endMs,
    pickPhotos,
    save,
    places: { ...places, buildings },
    pins: places.extraPlaces.map(({ key, lat, lng, buildingName }): ReportPin => ({ key, lat, lng, buildingName })),
  }
}

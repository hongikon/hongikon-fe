import { useEffect, useState } from 'react'
import { initialReportSchedule, resolveSchedule, type ReportSchedule } from '../../../utils/map/report/reportScheduleState'
import { REPORT_DEFAULT_DURATION_HOURS } from '../../../constants/report'
import { useMapData } from '../../../lib/mapData'
import type { ReportCategory } from '../../../types'
import { composerMissingFields } from '../../../utils/map/report/reportComposer'
import { scheduleError } from '../../../utils/map/report/reportSchedule'
import { resolvePlaceDraft, type ReportPin } from '../../../utils/map/report/reportPlaceDraft'
import { usePlaceDrafts } from './usePlaceDrafts'

/**
 * 제보 작성창의 입력값: 장소·카테고리·제목·설명·시간과, 그걸로 계산한 빠진 필수 항목.
 * 사진·등록 상태는 `useReportImages`·`useReportSubmission` 이 맡는다.
 */
export function useReportComposerForm(pins: readonly ReportPin[] | null) {
  const [category, setCategory] = useState<ReportCategory>('EVENT')
  // '+' 로 확정한 카테고리 라벨. 체크(확정) 전까지는 반영되지 않는다.
  const [customLabel, setCustomLabel] = useState('')
  // 입력 칸이 열려 있는 동안의 작업본. 확정해야 customLabel 로 옮겨간다 —
  // 취소를 누르면 이미 확정해 둔 라벨을 건드리지 않고 이 작업본만 버린다.
  const [customLabelDraft, setCustomLabelDraft] = useState('')
  const [customInputOpen, setCustomInputOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  /** 대표 핀의 소제목과 추가 핀. */
  const places = usePlaceDrafts()
  const { extraPlaces } = places
  /** 언제: 시작(지금/날짜·시간)과 끝(진행 시간/종료 시각). */
  const [schedule, setSchedule] = useState<ReportSchedule>(() => initialReportSchedule(REPORT_DEFAULT_DURATION_HOURS))
  /** 화면의 '지금'. 열려 있는 동안 30초마다 갱신해 지난 시각 칩을 막고 '지금 ~' 요약을 맞춘다. */
  const [now, setNow] = useState(() => Date.now())

  const { buildings } = useMapData()
  const { syncPins } = places
  // 핀 편집 화면에서 확정한 핀에 맞춰 장소 입력값을 옮긴다.
  useEffect(() => {
    if (pins) syncPins(pins)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins])

  const trimmedTitle = title.trim()
  const trimmedCustomLabel = customLabel.trim()
  const { startMs: shownStartMs, endMs: shownEndMs } = resolveSchedule(schedule, now)
  const scheduleProblem = scheduleError(shownStartMs, shownEndMs, now, category)

  const missing = composerMissingFields({
    // 장소 문제는 대표 핀까지 한 목록에서 본다.
    hasBuilding: true,
    offCampus: false,
    shownPlace: '',
    customInputOpen,
    customLabelDraft,
    trimmedTitle,
    scheduleProblem,
    extraPlaceProblem: extraPlaces.map((place) => resolvePlaceDraft(place, buildings).problem).find(Boolean) ?? null,
  })

  const resetForm = () => {
    setCategory('EVENT')
    setCustomLabel('')
    setCustomLabelDraft('')
    setCustomInputOpen(false)
    setTitle('')
    setContent('')
    places.loadPlaces('', [])
    setSchedule(initialReportSchedule(REPORT_DEFAULT_DURATION_HOURS))
    setNow(Date.now())
  }

  /** '+' 칩을 누르면 입력 칸을 연다. 이미 직접 입력을 확정해 뒀으면 그 값부터 고쳐 쓰게 한다. */
  const handleOpenCustomInput = () => {
    setCustomLabelDraft(customLabel)
    setCustomInputOpen(true)
  }

  const handleConfirmCustomLabel = () => {
    const trimmedDraft = customLabelDraft.trim()
    if (!trimmedDraft) return
    setCustomLabel(trimmedDraft)
    setCategory('ETC')
    setCustomInputOpen(false)
  }

  const handleCancelCustomInput = () => {
    setCustomInputOpen(false)
  }

  const handleSelectPresetCategory = (key: ReportCategory) => {
    setCategory(key)
    // 프리셋 '기타'와 직접 입력이 둘 다 category: 'ETC' 라, 직접 입력 라벨이
    // 남아 있으면 프리셋 '기타'를 골라도 직접 입력 칩이 계속 활성으로 보인다.
    setCustomLabel('')
    setCustomInputOpen(false)
  }

  const isCustomActive = category === 'ETC' && trimmedCustomLabel.length > 0

  return {
    category,
    customLabelDraft,
    setCustomLabelDraft,
    customInputOpen,
    title,
    setTitle,
    content,
    setContent,
    buildings,
    ...places,
    schedule,
    setSchedule,
    now,
    setNow,
    trimmedTitle,
    trimmedCustomLabel,
    isCustomActive,
    scheduleProblem,
    missing,
    resetForm,
    handleOpenCustomInput,
    handleConfirmCustomLabel,
    handleCancelCustomInput,
    handleSelectPresetCategory,
  }
}

export type ReportComposerForm = ReturnType<typeof useReportComposerForm>

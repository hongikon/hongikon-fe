import type { ReportOcrResponse } from '../../../apis/reports'
import type { ReportCategory } from '../../../types'
import { parseServerTime } from '../../common/serverTime'
import {
  REPORT_TIME_STEP_MINUTES,
  formatScheduleRange,
  parseReportDays,
  scheduleError,
  REPORT_MAX_DURATION_DAYS,
  formatDay,
  kstMidnight,
  nextStepAfter,
  type ReportDayHours,
  type ReportDaySpan,
} from './reportSchedule'

const VALID_CATEGORIES = new Set<ReportCategory>(['EVENT', 'PERFORMANCE', 'FOOD_TRUCK', 'BOOTH', 'ETC'])
const STEP_MS = REPORT_TIME_STEP_MINUTES * 60 * 1000
const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const KST_OFFSET_MS = 9 * HOUR_MS
const MAX_DURATION_MS = REPORT_MAX_DURATION_DAYS * DAY_MS
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const BACKEND_LONG_RANGE_WARNING_RE = /일정이\s*\d+일을\s*초과해/
const BACKEND_TRUNCATED_WARNING_RE = /감지된\s*날짜가\s*\d+개를\s*넘어/
const BACKEND_NO_TIME_WARNING = '시작·종료 시각이 없어'

export interface OcrScheduleDraft {
  startMs: number
  endMs: number
  /** 2일 이상 유효한 운영 시간이면 채워지고, 단일 기간이면 null. */
  days: ReportDaySpan[] | null
}

export interface OcrFormPatch {
  title: string | null
  category: ReportCategory | null
  customCategoryLabel: string | null
  placeLabel: string | null
  /** 건물 안 제보이며 유효 범위일 때만 값(지하는 음수). */
  floor: number | null
  schedule: OcrScheduleDraft | null
  /** 화면에 보여 줄 반영된 항목 이름 목록. */
  filledLabels: string[]
  /** 백엔드 경고 + 프론트 검증 경고(건물 불일치·허용 기간 초과 등). */
  warnings: string[]
  /** 포스터가 지도 핀 건물과 다른 건물을 가리키면 true. */
  buildingMismatch: boolean
}

export interface MapOcrOptions {
  /** 현재 지도 핀에 잡힌 건물(없으면 null). */
  currentBuilding: { id?: number; name: string } | null
  /** 현재 건물에 로비층(L) 같은 전용 층 목록이 있으면 해당 값 배열. */
  allowedBuildingFloors: readonly number[] | null
  offCampus: boolean
  now?: number
  maxTitleLength?: number
  maxCustomLabelLength?: number
  maxPlaceLength?: number
  maxFloor?: number
  maxBasement?: number
}

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength).trim()
}

function normalizeBuildingName(value: string): string {
  return value.toLowerCase().replace(/[\s()（）]/g, '')
}

function isSameBuilding(
  current: { id?: number; name: string },
  ocrId: number | null,
  ocrName: string | null,
): boolean {
  if (current.id !== undefined && ocrId !== null && current.id === ocrId) return true
  if (!ocrName) return false
  const a = normalizeBuildingName(current.name)
  const b = normalizeBuildingName(ocrName)
  return a === b || a.includes(b) || b.includes(a)
}

/** 타임존 없는 UTC ISO 문자열을 epoch ms 로 바꾼다. */
export function parseOcrUtcMs(value: string | null | undefined): number | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const ms = parseServerTime(trimmed)
  return Number.isFinite(ms) ? ms : null
}

/** "10:00:00" / "9:30" → "HH:mm". */
export function normalizeOcrClock(value: string | null | undefined): string | null {
  if (!value) return null
  const parts = value.trim().split(':')
  if (parts.length < 2) return null
  const h = Number(parts[0])
  const m = Number(parts[1])
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`
}

function roundToStep(ms: number): number {
  return Math.round(ms / STEP_MS) * STEP_MS
}

function normalizeDays(days: ReportOcrResponse['days']): ReportDayHours[] {
  const out: ReportDayHours[] = []
  for (const day of days) {
    const start = normalizeOcrClock(day.start)
    const end = normalizeOcrClock(day.end)
    if (day.date && start && end) {
      out.push({ date: day.date.trim(), start, end })
    }
  }
  return out
}

/** `YYYY-MM-DD`(한국 날짜) → 그날 한국 자정의 epoch ms. 달력상 없는 날짜면 null. */
function parseKstDateMidnight(date: string): number | null {
  const match = DATE_KEY_RE.exec(date.trim())
  if (!match) return null
  const y = Number(match[1])
  const mo = Number(match[2])
  const d = Number(match[3])
  const utc = new Date(Date.UTC(y, mo - 1, d))
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== mo - 1 || utc.getUTCDate() !== d) {
    return null
  }
  return utc.getTime() - KST_OFFSET_MS
}

function mapScheduleFromDetectedDates(
  detectedDates: readonly string[],
  now: number,
  warnings: string[],
  datesTruncated: boolean,
): OcrScheduleDraft | null {
  const midnights = Array.from(
    new Set(
      detectedDates
        .map(parseKstDateMidnight)
        .filter((ms): ms is number => ms !== null),
    ),
  ).sort((a, b) => a - b)

  if (midnights.length === 0) return null

  const todayMidnight = kstMidnight(now)
  const firstMidnight = midnights[0]
  const lastMidnight = midnights[midnights.length - 1]
  const defaultEndMs = lastMidnight + 23 * HOUR_MS + 50 * MINUTE_MS

  if (defaultEndMs <= now) {
    warnings.push(
      `인식한 날짜(${formatDay(firstMidnight)} ~ ${formatDay(lastMidnight)})는 이미 지났어요. 직접 선택해 주세요.`,
    )
    return null
  }

  const pastStart = firstMidnight < todayMidnight
  const startedAlready = firstMidnight <= todayMidnight
  const startMs = startedAlready ? nextStepAfter(now) : firstMidnight + 9 * HOUR_MS
  let endMs = defaultEndMs

  if (endMs <= startMs) {
    warnings.push(
      `인식한 날짜(${formatDay(firstMidnight)} ~ ${formatDay(lastMidnight)})로는 지금 이후 시각을 잡을 수 없어요. 직접 선택해 주세요.`,
    )
    return null
  }

  const maxEndMs = Math.floor((startMs + MAX_DURATION_MS) / STEP_MS) * STEP_MS
  const clamped = endMs > maxEndMs
  if (clamped) {
    endMs = maxEndMs
  }

  const problem = scheduleError(startMs, endMs, now)
  if (problem) {
    warnings.push(
      `인식한 날짜(${formatDay(firstMidnight)} ~ ${formatDay(lastMidnight)})는 바로 넣을 수 없어요. ${problem}`,
    )
    return null
  }

  const reasons: string[] = []
  if (datesTruncated) reasons.push('일부 날짜만 반영')
  if (pastStart) reasons.push('지난 날짜 제외')
  if (clamped) reasons.push(`최대 ${REPORT_MAX_DURATION_DAYS}일 제한`)

  const rangeText = formatScheduleRange(startMs, endMs)
  if (reasons.length > 0) {
    const checkTarget =
      datesTruncated || clamped ? '실제 시작·종료 시각과 종료일을' : '실제 시작·종료 시각을'
    const periodLabel =
      firstMidnight === lastMidnight
        ? `포스터 날짜(${formatDay(firstMidnight)})`
        : `포스터 기간(${formatDay(firstMidnight)} ~ ${formatDay(lastMidnight)})`
    warnings.push(
      `${periodLabel}에서 ${reasons.join(' · ')} 후 ${rangeText} 일정으로 임시 채웠어요. ${checkTarget} 확인해 주세요.`,
    )
  } else {
    warnings.push(
      `인식한 날짜(${rangeText})로 임시 채웠어요. 실제 시작·종료 시각을 확인해 주세요.`,
    )
  }

  return { startMs, endMs, days: null }
}

interface MappedSchedule {
  draft: OcrScheduleDraft
  fromDetectedDates: boolean
}

function mapSchedule(ocr: ReportOcrResponse, now: number, warnings: string[]): MappedSchedule | null {
  const normalizedDays = normalizeDays(ocr.days)
  if (normalizedDays.length >= 2) {
    const spans = parseReportDays({ days: normalizedDays })
    if (spans && spans.length >= 2) {
      const startMs = roundToStep(spans[0].startMs)
      const endMs = roundToStep(spans[spans.length - 1].endMs)
      const problem = scheduleError(startMs, endMs, now)
      if (!problem) {
        const roundedSpans = spans.map((span, idx) => {
          const s = idx === 0 ? startMs : roundToStep(span.startMs)
          const e = idx === spans.length - 1 ? endMs : roundToStep(span.endMs)
          return { ...span, startMs: s, endMs: Math.max(s + STEP_MS, e) }
        })
        return { draft: { startMs, endMs, days: roundedSpans }, fromDetectedDates: false }
      }
      warnings.push(
        `포스터 일정(${formatScheduleRange(startMs, endMs)})은 바로 넣을 수 없어요. ${problem}`,
      )
      return null
    }
  }

  const rawStart = parseOcrUtcMs(ocr.startsAt)
  const rawEnd = parseOcrUtcMs(ocr.endsAt)
  if (rawStart === null || rawEnd === null) {
    const datesTruncated = ocr.warnings.some((w) => BACKEND_TRUNCATED_WARNING_RE.test(w))
    const fallback = mapScheduleFromDetectedDates(ocr.detectedDates, now, warnings, datesTruncated)
    return fallback ? { draft: fallback, fromDetectedDates: true } : null
  }

  const startMs = roundToStep(rawStart)
  const endMs = roundToStep(rawEnd)
  const problem = scheduleError(startMs, endMs, now)
  if (problem) {
    warnings.push(
      `포스터 일정(${formatScheduleRange(startMs, endMs)})은 바로 넣을 수 없어요. ${problem}`,
    )
    return null
  }
  return { draft: { startMs, endMs, days: null }, fromDetectedDates: false }
}

/**
 * 백엔드 OCR 응답을 제보 작성창 패치로 변환한다.
 * - 지도 핀과 다른 건물이 인식되면 placeLabel·floor 를 덮어쓰지 않고 경고만 추가한다.
 * - 제보 허용 범위(14일 안 시작, 최대 7일, 과거 아님)를 벗어난 일정은 비워 두고 안내한다.
 */
export function mapOcrToFormPatch(ocr: ReportOcrResponse, options: MapOcrOptions): OcrFormPatch {
  const now = options.now ?? Date.now()
  const maxTitle = options.maxTitleLength ?? 100
  const maxCustomLabel = options.maxCustomLabelLength ?? 20
  const maxPlace = options.maxPlaceLength ?? 60
  const maxFloor = options.maxFloor ?? 30
  const maxBasement = options.maxBasement ?? 10

  let warnings = ocr.warnings.filter((w) => w.trim().length > 0)
  const filledLabels: string[] = []

  const rawTitle = ocr.title?.trim() ?? ''
  const title = rawTitle ? truncate(rawTitle, maxTitle) : null
  if (title) filledLabels.push('제목')

  const rawCat = ocr.category?.trim() as ReportCategory | undefined
  const category = rawCat && VALID_CATEGORIES.has(rawCat) ? rawCat : null
  const rawCustom = category === 'ETC' ? (ocr.customCategoryLabel?.trim() ?? '') : ''
  const customCategoryLabel = rawCustom ? truncate(rawCustom, maxCustomLabel) : null
  if (category) filledLabels.push('카테고리')

  const hasOcrBuilding = ocr.buildingId !== null || !!ocr.buildingName?.trim()
  let buildingMismatch = false
  if (hasOcrBuilding && options.currentBuilding) {
    buildingMismatch = !isSameBuilding(options.currentBuilding, ocr.buildingId, ocr.buildingName)
    if (buildingMismatch) {
      warnings.push(
        `포스터에는 '${ocr.buildingName ?? '다른 건물'}'(으)로 적혀 있어요. 지도 핀 위치와 맞는지 확인해 주세요.`,
      )
    }
  } else if (hasOcrBuilding && !options.currentBuilding) {
    warnings.push(
      `포스터에서 '${ocr.buildingName ?? '건물'}'(을)를 찾았어요. 지도 핀 위치가 맞는지 확인해 주세요.`,
    )
  }

  let placeLabel: string | null = null
  const rawPlace = ocr.placeLabel?.trim() ?? ''
  if (rawPlace && !buildingMismatch && (options.currentBuilding !== null || options.offCampus)) {
    placeLabel = truncate(rawPlace, maxPlace)
    filledLabels.push('장소')
  }

  let floor: number | null = null
  if (!buildingMismatch && options.currentBuilding && ocr.floor !== null && ocr.floor !== 0) {
    if (options.allowedBuildingFloors) {
      if (options.allowedBuildingFloors.includes(ocr.floor)) {
        floor = ocr.floor
        filledLabels.push('층')
      } else {
        warnings.push(`포스터의 ${ocr.floor < 0 ? `B${Math.abs(ocr.floor)}` : `${ocr.floor}F`} 층수가 이 건물 목록에 없어 직접 선택해 주세요.`)
      }
    } else if (ocr.floor < 0) {
      const clamped = Math.min(Math.abs(ocr.floor), maxBasement)
      floor = -clamped
      filledLabels.push('층')
    } else {
      floor = Math.min(ocr.floor, maxFloor)
      filledLabels.push('층')
    }
  }

  const beforeScheduleCount = warnings.length
  const mappedSchedule = mapSchedule(ocr, now, warnings)
  const addedScheduleWarning = warnings.length > beforeScheduleCount
  const schedule = mappedSchedule?.draft ?? null

  if (mappedSchedule) {
    filledLabels.push(mappedSchedule.fromDetectedDates ? '날짜' : '일정')
    if (mappedSchedule.fromDetectedDates) {
      warnings = warnings.filter(
        (w) =>
          !BACKEND_LONG_RANGE_WARNING_RE.test(w) &&
          !BACKEND_TRUNCATED_WARNING_RE.test(w) &&
          !w.includes(BACKEND_NO_TIME_WARNING),
      )
    }
  } else if (addedScheduleWarning) {
    // 프론트가 일정을 거부하고 이유를 안내했으므로 백엔드의 "전체 기간으로 채웠어요"·"시각이 없어" 안내는 뺀다.
    warnings = warnings.filter(
      (w) =>
        !BACKEND_LONG_RANGE_WARNING_RE.test(w) &&
        !w.includes(BACKEND_NO_TIME_WARNING),
    )
  }

  return {
    title,
    category,
    customCategoryLabel,
    placeLabel,
    floor,
    schedule,
    filledLabels,
    warnings: Array.from(new Set(warnings)),
    buildingMismatch,
  }
}
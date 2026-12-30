import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import AppModal from '../../common/AppModal'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { FONTS } from '../../../constants/typography'
import Button from '../../common/Button'
import ReportTimeSheet from './ReportTimeSheet'
import { menuStyles } from './ModerationMenu'
import { REPORT_START_MAX_DAYS, REPORT_TIME_STEP_MINUTES, formatClock, formatDay, type ReportDayHours } from '../../../utils/map/report/reportSchedule'
import ReportDaysEditor from './ReportDaysEditor'
import { useReportScheduleEditModal } from '../../../hooks/map/report/useReportScheduleEditModal'
import { DAY_MS } from '../../../utils/map/report/reportScheduleEditModal'
import type { ReportCategory } from '../../../types'

const STEP_MS = REPORT_TIME_STEP_MINUTES * 60 * 1000

export interface ReportScheduleEditModalProps {
  visible: boolean
  /** 서버 시각 문자열(UTC). */
  startsAt: string
  endsAt: string
  /** 날짜별 운영 시간(여러 날 제보). 없으면 한 번짜리. */
  days?: ReportDayHours[] | null
  saving: boolean
  /** 고른 카테고리. 공사·통제는 진행 기간 상한이 길다. */
  category?: ReportCategory
  onClose: () => void
  /** 시작을 고치지 않았으면 받은 startsAt 문자열을 그대로 넘긴다(서버가 같은 값이면 지난 시작도 받는다). */
  onSave: (next: { startsAt: string; endsAt: string; days?: ReportDayHours[] }) => void
}

/**
 * 공식 계정 작성자의 제보 시간 수정 시트(10-19 요청 — 행사가 늦게 시작하거나 길어질 때).
 * 이미 시작한 제보는 시작 시각을 바꿀 수 없고 종료만 고친다. 시작 전이면 둘 다(등록과 같은 범위).
 */
export default function ReportScheduleEditModal({
  visible,
  startsAt,
  endsAt,
  days,
  saving,
  category,
  onClose,
  onSave,
}: ReportScheduleEditModalProps) {
  const { insets, startMs, setStartMs, endMs, setEndMs, picker, setPicker, daily, setDaily, editedDays, setEditedDays, started, startChanged, todayMidnight, firstValidStart, startValid, endBase, endValid, startDayLabel, endDayLabel, problem, nextDays, unchanged, maxDays } = useReportScheduleEditModal({ visible, startsAt, endsAt, days, category })

  return (
    <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={menuStyles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="시간 수정 닫기">
        <Pressable style={[menuStyles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]} onPress={() => {}}>
          <Text style={styles.title} accessibilityRole="header">
            제보 시간 수정
          </Text>

          <TimeRow
            label="시작 시각"
            value={`${formatDay(startMs)} ${formatClock(startMs)}`}
            note={started ? '이미 시작해 바꿀 수 없어요' : undefined}
            disabled={started || saving}
            onPress={() => setPicker('start')}
          />
          <View style={styles.divider} />
          <TimeRow
            label="종료 시각"
            value={`${formatDay(endMs)} ${formatClock(endMs)}`}
            disabled={saving}
            onPress={() => setPicker('end')}
          />
          {endMs > startMs ? (
            <ReportDaysEditor
              startMs={startMs}
              endMs={endMs}
              enabled={daily}
              edited={editedDays}
              onChange={(patch) => {
                if (patch.daily !== undefined) setDaily(patch.daily)
                if (patch.edited) setEditedDays(patch.edited)
                if (patch.startMs !== undefined) setStartMs(patch.startMs)
                if (patch.endMs !== undefined) setEndMs(patch.endMs)
              }}
              earliestStart={firstValidStart}
              startLocked={started}
              maxDays={maxDays}
              disabled={saving}
            />
          ) : null}
          {problem ? <Text style={styles.problem}>{problem}</Text> : null}

          <View style={styles.actions}>
            <Button label="취소" variant="secondary" onPress={onClose} style={styles.action} />
            <Button
              label="저장"
              loading={saving}
              disabled={!!problem || unchanged}
              onPress={() =>
                onSave({
                  startsAt: startChanged ? new Date(startMs).toISOString() : startsAt,
                  endsAt: new Date(endMs).toISOString(),
                  // 생략하면 서버가 한 번짜리로 바꾼다.
                  ...(nextDays ? { days: nextDays } : {}),
                })
              }
              style={styles.action}
            />
          </View>

          <ReportTimeSheet
            visible={picker === 'start'}
            title="시작 시각"
            baseMidnight={todayMidnight}
            dayCount={REPORT_START_MAX_DAYS}
            dayLabel={startDayLabel}
            isValid={startValid}
            initialMs={startMs}
            onCancel={() => setPicker(null)}
            onConfirm={(ms) => {
              setPicker(null)
              // 종료는 고른 시각 그대로 둔다(등록 화면과 같은 동작, 10-22). 새 시작보다 앞이거나 7일을 넘을 때만 원래 진행 시간만큼 뒤로.
              setEndMs((prev) =>
                prev > ms && prev - ms <= maxDays * DAY_MS ? prev : ms + Math.max(prev - startMs, STEP_MS),
              )
              setStartMs(ms)
            }}
          />
          <ReportTimeSheet
            visible={picker === 'end'}
            title="종료 시각"
            baseMidnight={endBase}
            dayCount={maxDays + 1}
            dayLabel={endDayLabel}
            isValid={endValid}
            initialMs={endMs}
            onCancel={() => setPicker(null)}
            onConfirm={(ms) => {
              setPicker(null)
              setEndMs(ms)
            }}
          />
        </Pressable>
      </Pressable>
    </AppModal>
  )
}

function TimeRow({
  label,
  value,
  note,
  disabled,
  onPress,
}: {
  label: string
  value: string
  note?: string
  disabled: boolean
  onPress: () => void
}) {
  return (
    <TouchableOpacity
      style={[styles.row, disabled && styles.rowDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${value}${note ? `, ${note}` : ', 바꾸기'}`}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {note ? <Text style={styles.rowNote}>{note}</Text> : null}
      </View>
      <Text style={styles.rowValue}>{value}</Text>
      {!disabled && <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  title: { fontFamily: FONTS.semibold, fontSize: 16, color: COLORS.textPrimary, textAlign: 'center', marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingVertical: 8 },
  rowDisabled: { opacity: 0.6 },
  rowText: { flex: 1 },
  rowLabel: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textSecondary },
  rowNote: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
  rowValue: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.primary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.divider },
  problem: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.danger, marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  action: { flex: 1 },
})

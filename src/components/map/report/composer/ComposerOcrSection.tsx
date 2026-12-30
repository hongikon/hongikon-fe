import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../../constants/colors'
import { RADIUS } from '../../../../constants/spacing'
import { FONTS } from '../../../../constants/typography'
import type { ReportOcrState } from '../../../../hooks/map/report/useReportOcr'

interface ComposerOcrSectionProps {
  ocr: ReportOcrState
  disabled: boolean
}

/** 제보 작성창 상단의 포스터 자동 채우기 버튼 및 인식 결과/경고 배너. */
export default function ComposerOcrSection({ ocr, disabled }: ComposerOcrSectionProps) {
  const busy = disabled || ocr.loading
  const hasFeedback = ocr.filledLabels.length > 0 || ocr.warnings.length > 0

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="scan-outline" size={16} color={COLORS.primary} />
        <Text style={styles.title}>포스터로 자동 채우기</Text>
        <Text style={styles.badge}>선택</Text>
      </View>
      <Text style={styles.desc}>
        포스터를 자르고 똑바로 돌리면 제목·장소·일정을 자동으로 채워 드려요.
      </Text>

      <View style={styles.btnRow}>
        {Platform.OS !== 'web' && (
          <TouchableOpacity
            style={[styles.btn, busy && styles.disabled]}
            onPress={() => void ocr.handlePickForOcr('camera')}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="포스터 찍어서 자동 채우기"
          >
            <Ionicons name="camera-outline" size={16} color={COLORS.primary} />
            <Text style={styles.btnText}>포스터 촬영</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.btn, busy && styles.disabled]}
          onPress={() => void ocr.handlePickForOcr('library')}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="포스터 사진으로 자동 채우기"
        >
          <Ionicons name="images-outline" size={16} color={COLORS.primary} />
          <Text style={styles.btnText}>앨범에서 선택</Text>
        </TouchableOpacity>
      </View>

      {ocr.loading && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.statusText}>포스터 글씨를 읽고 있어요…</Text>
        </View>
      )}

      {ocr.error && (
        <View style={styles.errorBox}>
          <View style={styles.warnLine}>
            <Ionicons name="alert-circle-outline" size={14} color={COLORS.danger} style={styles.iconTop} />
            <Text style={styles.errorText}>{ocr.error}</Text>
          </View>
          {ocr.canRetry && (
            <TouchableOpacity
              onPress={ocr.handleRetry}
              accessibilityRole="button"
              accessibilityLabel="포스터 다시 인식하기"
            >
              <Text style={styles.linkText}>같은 사진으로 다시 시도</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {hasFeedback && !ocr.loading && (
        <View style={styles.resultBox}>
          {ocr.filledLabels.length > 0 && (
            <View style={styles.warnLine}>
              <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.primary} style={styles.iconTop} />
              <Text style={styles.resultText}>
                채운 항목: {ocr.filledLabels.join(' · ')} (등록 전에 꼭 확인해 주세요)
              </Text>
            </View>
          )}
          {ocr.warnings.map((warning) => (
            <View key={warning} style={styles.warnLine}>
              <Ionicons name="alert-circle-outline" size={14} color={COLORS.danger} style={styles.iconTop} />
              <Text style={styles.warnText}>{warning}</Text>
            </View>
          ))}
          {ocr.canAttachPoster && (
            <TouchableOpacity
              style={styles.attachBtn}
              onPress={ocr.attachPosterToImages}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel="인식한 포스터를 제보 사진에 첨부"
            >
              <Ionicons name="add-circle-outline" size={14} color={COLORS.primary} />
              <Text style={styles.attachText}>이 사진 제보에 첨부하기</Text>
            </TouchableOpacity>
          )}
          {ocr.isPosterAttached && (
            <Text style={styles.attachedNote}>이 포스터를 아래 사진 목록에 첨부했어요.</Text>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    marginBottom: 8,
    gap: 8,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.primary },
  badge: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  desc: { fontFamily: FONTS.regular, fontSize: 12, lineHeight: 17, color: COLORS.textSecondary },
  btnRow: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.chipBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnText: { fontFamily: FONTS.semibold, fontSize: 12.5, color: COLORS.primary },
  disabled: { opacity: 0.5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  statusText: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.primary },
  errorBox: { gap: 6, backgroundColor: COLORS.white, borderRadius: RADIUS.sm, padding: 8 },
  resultBox: { gap: 6, backgroundColor: COLORS.white, borderRadius: RADIUS.sm, padding: 8 },
  warnLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  iconTop: { marginTop: 2 },
  resultText: { flex: 1, fontFamily: FONTS.medium, fontSize: 12, lineHeight: 17, color: COLORS.primary },
  warnText: { flex: 1, fontFamily: FONTS.regular, fontSize: 12, lineHeight: 17, color: COLORS.textSecondary },
  errorText: { flex: 1, fontFamily: FONTS.regular, fontSize: 12, lineHeight: 17, color: COLORS.danger },
  linkText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary, textDecorationLine: 'underline' },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingTop: 2,
  },
  attachText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
  attachedNote: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textTertiary },
})
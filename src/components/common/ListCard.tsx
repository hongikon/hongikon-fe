import { memo, type ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { RADIUS } from '../../constants/spacing'
import { FONTS } from '../../constants/typography'

interface Props {
  onPress: () => void
  /** 위 줄 왼쪽(분류 배지·작성자 등)과 오른쪽(날짜·북마크 등). */
  topLeft?: ReactNode
  topRight?: ReactNode
  title: string
  preview?: string
  /** 미리보기 줄 수(기본 1). 눌러서 펼치는 카드가 늘려 쓴다. */
  previewLines?: number
  /** 맨 아래 줄(구분선 위). 출처·반응 수 등. */
  footer?: ReactNode
  accessibilityLabel?: string
}

/**
 * 목록 카드 한 장의 틀. 공지(NewsCard)와 게시판 글(PostListItem)이 같은 틀을 써서 한 모양으로 보인다:
 * 흰 둥근 카드 → 위 줄(왼쪽·오른쪽) → 제목 두 줄 → 미리보기 한 줄 → 구분선 아래 줄.
 * 새 목록(캠퍼스·건물 게시판 등)도 이 틀에 내용만 채운다.
 */
function ListCard({ onPress, topLeft, topRight, title, preview, previewLines = 1, footer, accessibilityLabel }: Props) {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      <View style={styles.top}>
        <View style={styles.topLeft}>{topLeft}</View>
        <View style={styles.topRight}>{topRight}</View>
      </View>
      <Text style={[styles.title, !preview && styles.titleAlone]} numberOfLines={2}>
        {title}
      </Text>
      {preview ? (
        <Text style={styles.preview} numberOfLines={previewLines}>
          {preview}
        </Text>
      ) : null}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </TouchableOpacity>
  )
}

export default memo(ListCard)

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: 16 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 16, fontFamily: FONTS.semibold, color: COLORS.textPrimary, lineHeight: 22, marginBottom: 4 },
  titleAlone: { marginBottom: 10 },
  preview: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 10 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.divider },
})

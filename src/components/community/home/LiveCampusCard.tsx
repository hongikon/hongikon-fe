import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'
import { reportCategoryMeta } from '../../../constants/reportCategories'
import FlameIcon from '../../common/FlameIcon'
import type { ReportListItem } from '../../../types'
import { formatLiveRemaining } from '../../../utils/community/home'
import { HOME_COLORS } from './homeColors'

interface Props {
  report: ReportListItem
  place: string
  onPress: (report: ReportListItem) => void
}

/** '지금 캠퍼스에서' 카드: 분류 아이콘, LIVE·남은 시간, 제목, 장소, 공감·댓글 수. 누르면 지도에서 그 제보로. */
function LiveCampusCard({ report, place, onPress }: Props) {
  const meta = reportCategoryMeta(report.category)
  const remaining = formatLiveRemaining(report.endsAt)
  return (
    <Pressable
      onPress={() => onPress(report)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`진행 중, ${report.title}, ${place}${remaining ? `, ${remaining}` : ''}. 지도에서 보기`}
    >
      <View style={styles.top}>
        <View style={styles.icon}>
          <Ionicons name={meta.icon} size={18} color={COLORS.primary} />
        </View>
        <View style={styles.liveRow}>
          <View style={styles.dot} />
          <Text style={styles.live}>LIVE{remaining ? ` · ${remaining}` : ''}</Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {report.title}
      </Text>
      <Text style={styles.place} numberOfLines={1}>
        {place}
      </Text>
      <View style={styles.meta}>
        <Text style={styles.category}>{report.category === 'ETC' && report.customCategoryLabel ? report.customCategoryLabel : meta.label}</Text>
        {report.fireCount ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <FlameIcon variant="full" size={13} />
            <Text style={styles.metaText}>{report.fireCount}</Text>
          </View>
        ) : null}
        {report.commentCount ? <Text style={styles.metaText}>댓글 {report.commentCount}</Text> : null}
      </View>
    </Pressable>
  )
}

export default memo(LiveCampusCard)

const styles = StyleSheet.create({
  card: {
    width: 232,
    padding: SPACING.md + 2,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    shadowColor: '#05014A',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  pressed: { opacity: 0.85 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  icon: { width: 34, height: 34, borderRadius: RADIUS.sm + 4, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: HOME_COLORS.live },
  live: { fontFamily: FONTS.bold, fontSize: 12, color: HOME_COLORS.live },
  title: { ...TYPE.subhead, fontSize: 16, lineHeight: 22, color: COLORS.textPrimary, marginTop: SPACING.sm + 2 },
  place: { ...TYPE.callout, color: COLORS.textSecondary, marginTop: SPACING.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.sm },
  category: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary, backgroundColor: COLORS.primarySoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  metaText: { ...TYPE.caption, color: COLORS.textTertiary },
})

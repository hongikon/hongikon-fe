import { Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { COLORS } from '../../../constants/colors'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'
import type { CommunityStats } from '../../../apis/communityPosts'

/**
 * 커뮤니티 이용 현황: 머리 카드 안의 '살짝 들어간 유리 칸'(소식의 세그먼트 칸과 같은 모양)에 두 칸으로 —
 * 지금(최근 10분) 이용 중인 사람 수 · 오늘 방문 횟수. 숫자만 보여 준다.
 */
export default function UsageStats({ stats }: { stats: CommunityStats }) {
  return (
    <View style={styles.track} accessible accessibilityLabel={`지금 ${stats.activeNow}명 이용 중, 오늘 방문 ${stats.visitsToday}회`}>
      <View style={styles.cell}>
        <View style={styles.dot} />
        <Text style={styles.text}>
          지금 <Text style={styles.num}>{stats.activeNow}명</Text> 이용 중
        </Text>
      </View>
      <View style={styles.cell}>
        <Text style={styles.text}>
          오늘 <Text style={styles.num}>{stats.visitsToday}회</Text> 방문
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: SPACING.xs,
    borderRadius: RADIUS.floating,
    backgroundColor: 'rgba(118,118,128,0.06)',
    ...(Platform.OS === 'web'
      ? ({ boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.08), inset 0 1px 2px rgba(0,0,0,0.06)' } as ViewStyle)
      : null),
  },
  cell: { flex: 1, height: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  text: { ...TYPE.caption, fontSize: 13, color: COLORS.textSecondary },
  num: { fontFamily: FONTS.semibold, color: COLORS.textPrimary },
})

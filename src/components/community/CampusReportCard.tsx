import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../constants/colors'
import { RADIUS } from '../../constants/spacing'
import { FONTS } from '../../constants/typography'
import { reportCategoryMeta } from '../../constants/reportCategories'
import type { ReportListItem } from '../../types'
import { formatPostTime } from '../../utils/community/posts'
import FlameIcon from '../common/FlameIcon'
import ListCard from '../common/ListCard'

export type CampusPhase = 'live' | 'upcoming' | 'ended'

interface Props {
  report: ReportListItem
  phase: CampusPhase
  place: string
  /** 지난 제보를 펼쳐 놓았는지(본문 전체). */
  expanded?: boolean
  onPress: (report: ReportListItem) => void
}

const PHASE_LABEL: Record<CampusPhase, string> = { live: '진행 중', upcoming: '예정', ended: '종료' }

/** 캠퍼스 게시판의 제보 한 장. 공지·게시판 글과 같은 틀(ListCard): 분류·상태 / 시각, 제목, 장소·본문, 불꽃·댓글. */
function CampusReportCard({ report, phase, place, expanded = false, onPress }: Props) {
  const meta = reportCategoryMeta(report.category)
  const label = report.category === 'ETC' && report.customCategoryLabel ? report.customCategoryLabel : meta.label
  const body = expanded && report.content ? `${place}\n${report.content}` : place
  return (
    <ListCard
      onPress={() => onPress(report)}
      accessibilityLabel={`${PHASE_LABEL[phase]}, ${report.title}, ${place}`}
      topLeft={
        <>
          <View style={styles.badge}>
            <Ionicons name={meta.icon} size={12} color={COLORS.primary} />
            <Text style={styles.badgeText}>{label}</Text>
          </View>
          <Text style={[styles.phase, phase === 'live' && styles.phaseLive]}>{PHASE_LABEL[phase]}</Text>
        </>
      }
      topRight={<Text style={styles.time}>{formatPostTime(phase === 'ended' ? report.endsAt : report.startsAt)}</Text>}
      title={report.title}
      preview={body || undefined}
      previewLines={expanded ? 8 : 1}
      footer={
        <>
          <View style={styles.count}>
            <FlameIcon variant={report.fireCount ? 'full' : 'outline'} size={14} />
            <Text style={styles.countText}>{report.fireCount ?? 0}</Text>
          </View>
          <View style={styles.count}>
            <Ionicons name="chatbubble-outline" size={13} color={COLORS.textTertiary} />
            <Text style={styles.countText}>{report.commentCount ?? 0}</Text>
          </View>
        </>
      }
    />
  )
}

export default memo(CampusReportCard)

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, backgroundColor: COLORS.fill },
  badgeText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
  phase: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.textTertiary },
  phaseLive: { color: COLORS.primary, fontFamily: FONTS.bold },
  time: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textTertiary },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3, marginRight: 14 },
  countText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textTertiary },
})

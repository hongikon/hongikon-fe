import { useState } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE } from '../constants/glass'
import { layoutStyles } from '../constants/layout'
import { SPACING } from '../constants/spacing'
import { FONTS } from '../constants/typography'
import type { ReportListItem } from '../types'
import { requestMapIntent } from '../lib/mapIntents'
import { useMapData } from '../lib/mapData'
import { reportPlaceText } from '../utils/map/report/shareReport'
import { useCampusReports } from '../hooks/community/useCampusReports'
import { useTabBarInset } from '../hooks/common/useTabBarInset'
import CampusReportCard, { type CampusPhase } from '../components/community/CampusReportCard'
import ScreenHeader from '../components/common/ScreenHeader'
import EmptyState from '../components/common/EmptyState'
import RetryableError from '../components/common/RetryableError'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityCampus'>

type Row =
  | { kind: 'title'; key: string; text: string }
  | { kind: 'report'; key: string; report: ReportListItem; phase: CampusPhase }

/**
 * 캠퍼스 게시판: 지금·예정 제보가 맨 위, 아래로 지난 제보가 최근에 끝난 순으로 이어진다(끝까지 내리면 다음 쪽).
 * 진행 중·예정 제보를 누르면 지도에서 그 제보로, 지난 제보를 누르면 그 자리에서 본문이 펼쳐진다(지도에서는 내려간 제보).
 */
export default function CommunityCampusScreen({ navigation }: Props) {
  const c = useCampusReports()
  const { buildings } = useMapData()
  const tabInset = useTabBarInset()
  const [openedPast, setOpenedPast] = useState<ReadonlySet<number>>(new Set())

  const rows: Row[] = []
  const now = Date.now()
  if (c.live.length > 0) {
    rows.push({ kind: 'title', key: 't-live', text: '지금과 곧 시작' })
    for (const report of c.live) {
      rows.push({ kind: 'report', key: `l${report.id}`, report, phase: Date.parse(`${report.startsAt}Z`) > now ? 'upcoming' : 'live' })
    }
  }
  if (c.past.length > 0) {
    rows.push({ kind: 'title', key: 't-past', text: '지난 제보' })
    for (const report of c.past) rows.push({ kind: 'report', key: `p${report.id}`, report, phase: 'ended' })
  }

  const press = (report: ReportListItem, phase: CampusPhase) => {
    if (phase === 'ended') {
      setOpenedPast((prev) => {
        const next = new Set(prev)
        if (next.has(report.id)) next.delete(report.id)
        else next.add(report.id)
        return next
      })
      return
    }
    requestMapIntent({ type: 'focusReport', reportId: report.id })
    navigation.getParent()?.navigate('Map')
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="캠퍼스" onBack={() => navigation.goBack()} card style={layoutStyles.readable} />
      {!c.loaded ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : c.error && rows.length === 0 ? (
        <View style={styles.center}>
          <RetryableError message={c.error.message} isNetworkError={c.error.network} onRetry={() => void c.reload()} retrying={c.refreshing} />
        </View>
      ) : (
        <FlatList
          style={layoutStyles.readable}
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={({ item }) =>
            item.kind === 'title' ? (
              <Text style={styles.sectionTitle}>{item.text}</Text>
            ) : (
              <CampusReportCard
                report={item.report}
                phase={item.phase}
                place={reportPlaceText(item.report, buildings)}
                expanded={item.phase === 'ended' && openedPast.has(item.report.id)}
                onPress={(r) => press(r, item.phase)}
              />
            )
          }
          onEndReached={() => void c.loadMore()}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={c.refreshing && rows.length > 0} onRefresh={() => void c.reload()} tintColor={COLORS.primary} />}
          contentContainerStyle={[styles.list, { paddingBottom: tabInset + SPACING.xxl }]}
          ListEmptyComponent={<EmptyState icon="map-outline" message="아직 제보가 없어요" description="캠퍼스에서 일어나는 일은 지도에서 제보할 수 있어요." />}
          ListFooterComponent={c.loadingMore ? <ActivityIndicator style={styles.footer} color={COLORS.primary} /> : null}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: GLASS_BASE },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
  list: { flexGrow: 1, paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, gap: SPACING.sm },
  sectionTitle: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.textPrimary, paddingHorizontal: SPACING.xs, paddingTop: SPACING.sm },
  footer: { paddingVertical: SPACING.lg },
})

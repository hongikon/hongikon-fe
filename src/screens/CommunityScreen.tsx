import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SPACING } from '../constants/spacing'
import { FONTS, TYPE } from '../constants/typography'
import { boardFromApi, type CommunityBoard } from '../constants/communityBoards'
import type { ReportListItem } from '../types'
import { useAuth } from '../contexts/AuthContext'
import { useMapData } from '../lib/mapData'
import { requestMapIntent } from '../lib/mapIntents'
import { reportPlaceText } from '../utils/map/report/shareReport'
import { useTabBarInset } from '../hooks/common/useTabBarInset'
import { useCommunityHome } from '../hooks/community/useCommunityHome'
import TrendingTicker from '../components/community/home/TrendingTicker'
import LiveCampusCard from '../components/community/home/LiveCampusCard'
import BoardTiles from '../components/community/home/BoardTiles'
import JoinStudentCard from '../components/community/home/JoinStudentCard'
import { HOME_COLORS } from '../components/community/home/homeColors'
import PostListItem from '../components/community/PostListItem'
import SchoolVerificationModal from '../components/settings/SchoolVerificationModal'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityHome'>

/**
 * 커뮤니티 첫 화면(시안 v2 A + 색 v3 A1, 12-05). 옅은 라벤더 머리에 검색창·지금 뜨는 키워드(한 줄씩 넘어감)·
 * 지금 진행 중인 캠퍼스 제보 카드, 아래는 게시판 타일과 모든 게시판 새 글(학교 인증 전이면 인증 안내).
 */
export default function CommunityScreen({ navigation }: Props) {
  const { logout } = useAuth()
  const { buildings } = useMapData()
  const tabInset = useTabBarInset()
  const home = useCommunityHome()
  const [verifyVisible, setVerifyVisible] = useState(false)

  const goMap = () => navigation.getParent()?.navigate('Map')
  const openReport = (report: ReportListItem) => {
    requestMapIntent({ type: 'focusReport', reportId: report.id })
    goMap()
  }
  const openBoard = (board: CommunityBoard) =>
    board.studentOnly ? navigation.navigate('CommunityBoard', { boardId: board.id }) : goMap()
  const search = (q?: string) => navigation.navigate('CommunitySearch', q ? { q } : undefined)

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[layoutStyles.readable, { paddingBottom: tabInset + 80 }]}
        refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => void home.refresh()} tintColor={COLORS.primary} />}
      >
        <View style={styles.hero}>
          <Text style={styles.title}>커뮤니티</Text>
          <Pressable style={styles.search} onPress={() => search()} accessibilityRole="search" accessibilityLabel="학교 이야기 검색">
            <Ionicons name="search" size={18} color={COLORS.textTertiary} />
            <Text style={styles.searchText}>학교 이야기 검색</Text>
          </Pressable>
          <TrendingTicker keywords={home.trending} onPick={search} />

          <View style={styles.liveHead}>
            <View style={styles.liveTitleRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveTitle}>지금 캠퍼스에서</Text>
            </View>
            <Pressable onPress={goMap} hitSlop={8} accessibilityRole="link">
              <Text style={styles.link}>지도에서 보기 ›</Text>
            </Pressable>
          </View>
          {home.live && home.live.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards} style={styles.cardsScroll}>
              {home.live.map((report) => (
                <LiveCampusCard key={report.id} report={report} place={reportPlaceText(report, buildings)} onPress={openReport} />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.liveEmpty}>
              <Text style={styles.liveEmptyText}>
                {home.live === null ? '불러오는 중…' : '지금 진행 중인 캠퍼스 제보가 없어요. 행사·전시·팝업을 보면 지도에서 알려 주세요.'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>게시판</Text>
          <BoardTiles locked={!home.verified} onOpen={openBoard} />

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>새 글</Text>
            {home.verified ? <Text style={styles.sectionHint}>모든 게시판</Text> : null}
          </View>
          {home.verified ? (
            home.recent && home.recent.length > 0 ? (
              <View style={styles.feed}>
                {home.recent.map((post) => (
                  <PostListItem
                    key={post.id}
                    post={post}
                    boardLabel={boardFromApi(post.board)?.name}
                    onPress={(p) => {
                      const board = boardFromApi(p.board)
                      if (board) navigation.navigate('CommunityPost', { boardId: board.id, postId: p.id })
                    }}
                  />
                ))}
              </View>
            ) : (
              <Text style={styles.empty}>{home.recent === null ? '불러오는 중…' : '아직 글이 없어요. 첫 글을 남겨 보세요.'}</Text>
            )
          ) : (
            <JoinStudentCard guest={home.isGuest} onPress={() => (home.isGuest ? void logout() : setVerifyVisible(true))} />
          )}
        </View>
      </ScrollView>

      {home.verified ? (
        <Pressable
          style={[styles.fab, { bottom: tabInset + SPACING.md }]}
          onPress={() => navigation.navigate('CommunityWrite', {})}
          accessibilityRole="button"
          accessibilityLabel="글쓰기"
        >
          <Ionicons name="create-outline" size={18} color={COLORS.white} />
          <Text style={styles.fabText}>글쓰기</Text>
        </Pressable>
      ) : null}

      {!home.isGuest ? (
        <SchoolVerificationModal
          visible={verifyVisible}
          onClose={() => setVerifyVisible(false)}
          current={home.school.status}
          onVerified={home.school.setVerified}
        />
      ) : null}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: HOME_COLORS.heroBg },
  scroll: { flex: 1, backgroundColor: COLORS.white },
  hero: {
    backgroundColor: HOME_COLORS.heroBg,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  title: { fontFamily: FONTS.bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.5, color: HOME_COLORS.heroText },
  search: {
    marginTop: SPACING.md,
    height: 46,
    borderRadius: 23,
    backgroundColor: HOME_COLORS.searchBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    shadowColor: '#05014A',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  searchText: { ...TYPE.body, color: COLORS.textTertiary },
  liveHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg },
  liveTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: HOME_COLORS.live },
  liveTitle: { fontFamily: FONTS.bold, fontSize: 16, color: HOME_COLORS.heroText },
  link: { ...TYPE.caption, fontSize: 13, color: HOME_COLORS.heroSub },
  cardsScroll: { marginHorizontal: -SPACING.xl, marginTop: SPACING.md },
  cards: { gap: SPACING.sm + 2, paddingHorizontal: SPACING.xl },
  liveEmpty: { marginTop: SPACING.md, padding: SPACING.lg, borderRadius: 20, backgroundColor: COLORS.white },
  liveEmptyText: { ...TYPE.callout, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  body: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: SPACING.xxl, marginBottom: SPACING.xs },
  sectionTitle: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.textPrimary, marginBottom: SPACING.md },
  sectionHint: { ...TYPE.caption, fontSize: 13, color: COLORS.textTertiary },
  feed: { marginHorizontal: -SPACING.lg },
  empty: { ...TYPE.callout, color: COLORS.textTertiary, paddingVertical: SPACING.lg },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    height: 50,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#05014A',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  fabText: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.white },
})

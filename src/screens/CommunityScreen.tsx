import { useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE, GLASS_SURFACE } from '../constants/glass'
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
import type { PostSummary } from '../apis/communityPosts'
import { useCommunityHome } from '../hooks/community/useCommunityHome'
import TrendingBoard from '../components/community/home/TrendingBoard'
import { useTrendingBoard } from '../hooks/community/useTrendingBoard'
import { useCommunityStats } from '../hooks/community/useCommunityStats'
import TabHeaderCard, { HeaderCircleButton } from '../components/common/TabHeaderCard'
import UsageStats from '../components/community/home/UsageStats'
import { requestAskGuide } from '../lib/askIntents'
import LiveCampusCard from '../components/community/home/LiveCampusCard'
import BoardTiles from '../components/community/home/BoardTiles'
import JoinStudentCard from '../components/community/home/JoinStudentCard'
import { HOME_COLORS } from '../components/community/home/homeColors'
import PostListItem from '../components/community/PostListItem'
import SchoolVerificationModal from '../components/settings/SchoolVerificationModal'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityHome'>

/**
 * 커뮤니티 첫 화면(시안 v2 A + 색 v3 A1, 12-05). 옅은 라벤더 머리에 검색창·지금 뜨는 키워드(한 줄씩 넘어감)·
 * 지금 진행 중인 캠퍼스 제보 카드, 아래는 게시판 타일과 모든 게시판 새 글. 학교 인증 전이면 게시판 위에 안내 카드를 두고 새 글은 숨긴다.
 */
export default function CommunityScreen({ navigation }: Props) {
  const { logout } = useAuth()
  const { buildings } = useMapData()
  const tabInset = useTabBarInset()
  const home = useCommunityHome()
  const board = useTrendingBoard()
  const stats = useCommunityStats()
  const [verifyVisible, setVerifyVisible] = useState(false)

  const goMap = () => navigation.getParent()?.navigate('Map')
  const openReport = (report: ReportListItem) => {
    requestMapIntent({ type: 'focusReport', reportId: report.id })
    goMap()
  }
  const openBoard = (board: CommunityBoard) =>
    board.source === 'posts' ? navigation.navigate('CommunityBoard', { boardId: board.id }) : navigation.navigate('CommunityCampus')
  const search = (q?: string) => navigation.navigate('CommunitySearch', q ? { q } : undefined)

  const openPost = (p: PostSummary) => {
    const target = boardFromApi(p.board)
    if (target) navigation.navigate('CommunityPost', { boardId: target.id, postId: p.id })
  }
  const postRow = (post: PostSummary) => <PostListItem key={post.id} post={post} boardLabel={boardFromApi(post.board)?.name} onPress={openPost} />

  const trendingRows = {
    keyword: home.trending.map((k) => ({ key: k.word, label: k.word, hint: k.trend === 'NEW' ? 'NEW' : undefined, onPress: () => search(k.word) })),
    post: home.hot.map((p) => ({ key: String(p.id), label: p.title, hint: boardFromApi(p.board)?.name, onPress: () => openPost(p) })),
    ask: board.asks.map((g) => ({
      key: `${g.flowId}/${g.nodeId}`,
      label: g.label,
      onPress: () => {
        requestAskGuide(g)
        navigation.getParent()?.navigate('Ask')
      },
    })),
    notice: board.notices.map((n) => ({
      key: n.id,
      label: n.title,
      onPress: () => navigation.getParent()?.getParent()?.navigate('NewsDetail', { newsId: n.id }),
    })),
  }
  const trendingEmpty = {
    keyword: home.isGuest ? '로그인하면 볼 수 있어요' : '아직 모인 키워드가 없어요',
    post: home.verified ? '불꽃이나 댓글이 달리면 올라와요' : '학교 인증하면 볼 수 있어요',
    ask: '아직 모인 질문이 없어요',
    notice: '아직 모인 공지가 없어요',
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 소식·설정과 같은 둥근 흰 머리 카드: 제목 + 오른쪽 동그란 검색 버튼, 그 아래 이용 현황. */}
      <TabHeaderCard
        title="커뮤니티"
        right={
          <HeaderCircleButton onPress={() => search()} accessibilityLabel="학교 이야기 검색">
            <Ionicons name="search" size={20} color={COLORS.textPrimary} />
          </HeaderCircleButton>
        }
      >
        {stats ? <UsageStats stats={stats} /> : null}
      </TabHeaderCard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[layoutStyles.readable, { paddingBottom: tabInset + 80 }]}
        scrollEventThrottle={100}
        onScroll={({ nativeEvent: e }) => {
          // 바닥에서 400 안쪽이면 '새 글' 다음 쪽.
          if (e.contentSize.height - e.contentOffset.y - e.layoutMeasurement.height < 400) void home.loadMore()
        }}
        refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => void home.refresh()} tintColor={COLORS.primary} />}
      >
        <View style={styles.hero}>
          <TrendingBoard
            rows={trendingRows}
            empty={trendingEmpty}
            onMorePosts={home.verified ? () => navigation.navigate('CommunityHot') : undefined}
          />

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
                {home.live === null ? '불러오는 중…' : '지금 진행 중인 제보가 없어요'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          {!home.verified ? (
            <View style={styles.join}>
              <JoinStudentCard guest={home.isGuest} onPress={() => (home.isGuest ? void logout() : setVerifyVisible(true))} />
            </View>
          ) : null}
          <Text style={styles.sectionTitle}>게시판</Text>
          <BoardTiles locked={!home.verified} onOpen={openBoard} onOpenBuilding={() => navigation.navigate('CommunityBuilding')} />
          {!home.isGuest ? (
            <>
              {home.verified && home.hot.length > 0 ? (
                <>
                  <View style={styles.sectionHead}>
                    <Text style={styles.sectionTitle}>인기</Text>
                    <Pressable onPress={() => navigation.navigate('CommunityHot')} hitSlop={8} accessibilityRole="link" accessibilityLabel="인기 글 더보기">
                      <Text style={styles.sectionHint}>더보기 ›</Text>
                    </Pressable>
                  </View>
                  <View style={styles.feed}>{home.hot.slice(0, 3).map(postRow)}</View>
                </>
              ) : null}
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>새 글</Text>
                <Text style={styles.sectionHint}>{home.verified ? '모든 게시판' : '누구나 게시판'}</Text>
              </View>
              {home.recent && home.recent.length > 0 ? (
                <View style={styles.feed}>
                  {home.recent.map(postRow)}
                </View>
              ) : (
                <Text style={styles.empty}>{home.recent === null ? '불러오는 중…' : home.verified ? '아직 글이 없어요. 첫 글을 남겨 보세요.' : '누구나 게시판에 아직 글이 없어요.'}</Text>
              )}
              {home.loadingMore ? <ActivityIndicator style={{ paddingVertical: SPACING.lg }} color={COLORS.primary} /> : null}
            </>
          ) : null}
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
  scroll: { flex: 1, backgroundColor: GLASS_BASE },
  hero: {
    backgroundColor: HOME_COLORS.heroBg,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  search: {
    marginTop: SPACING.md,
    height: 46,
    borderRadius: 23,
    ...GLASS_SURFACE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  searchText: { ...TYPE.body, color: COLORS.textTertiary },
  liveHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg },
  liveTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: HOME_COLORS.live },
  liveTitle: { fontFamily: FONTS.bold, fontSize: 16, color: HOME_COLORS.heroText },
  link: { ...TYPE.caption, fontSize: 13, color: HOME_COLORS.heroSub },
  cardsScroll: { marginHorizontal: -SPACING.xl, marginTop: SPACING.md },
  cards: { gap: SPACING.sm + 2, paddingHorizontal: SPACING.xl },
  liveEmpty: { marginTop: SPACING.sm, paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.lg, backgroundColor: COLORS.white },
  liveEmptyText: { ...TYPE.callout, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  body: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg },
  join: { marginBottom: SPACING.lg },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: SPACING.xl },
  sectionTitle: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.textPrimary, marginBottom: SPACING.md },
  sectionHint: { ...TYPE.caption, fontSize: 13, color: COLORS.textTertiary },
  feed: { gap: SPACING.sm },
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

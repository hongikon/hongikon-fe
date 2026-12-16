import { useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE } from '../constants/glass'
import { layoutStyles } from '../constants/layout'
import { SPACING } from '../constants/spacing'
import { TYPE } from '../constants/typography'
import { boardFromApi } from '../constants/communityBoards'
import { useAuth } from '../contexts/AuthContext'
import { getHotPosts, type HotPeriod, type PostSummary } from '../apis/communityPosts'
import { useHiddenAuthorKeys, withoutHiddenAuthors } from '../lib/hiddenAuthors'
import { useTabBarInset } from '../hooks/common/useTabBarInset'
import ScreenHeader from '../components/common/ScreenHeader'
import Chip from '../components/common/Chip'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import PostListItem from '../components/community/PostListItem'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityHot'>

const PERIODS: { id: HotPeriod; name: string }[] = [
  { id: 'DAY', name: '오늘 하루' },
  { id: 'WEEK', name: '최근 7일' },
  { id: 'MONTH', name: '최근 30일' },
  { id: 'ALL', name: '전체 기간' },
]

/** 지금 뜨는 게시글 더보기: 기간을 골라 30위까지. */
export default function CommunityHotScreen({ navigation }: Props) {
  const [period, setPeriod] = useState<HotPeriod>('DAY')
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="지금 뜨는 게시글" onBack={() => navigation.goBack()} card style={layoutStyles.readable} />
      <View style={[styles.periods, layoutStyles.readable]}>
        {PERIODS.map((p) => (
          <Chip key={p.id} label={p.name} role="radio" selected={period === p.id} onPress={() => setPeriod(p.id)} />
        ))}
      </View>
      <View style={[styles.body, layoutStyles.readable]}>
        <StudentOnlyGate boardName="인기">
          <HotList
            period={period}
            onOpen={(post) => {
              const board = boardFromApi(post.board)
              if (board) navigation.navigate('CommunityPost', { boardId: board.id, postId: post.id })
            }}
          />
        </StudentOnlyGate>
      </View>
    </SafeAreaView>
  )
}

function HotList({ period, onOpen }: { period: HotPeriod; onOpen: (post: PostSummary) => void }) {
  const { accessToken } = useAuth()
  const hidden = useHiddenAuthorKeys()
  const tabInset = useTabBarInset()
  const [result, setResult] = useState<{ period: HotPeriod; items: PostSummary[] | null } | null>(null)

  useEffect(() => {
    if (!accessToken) return
    const abort = new AbortController()
    getHotPosts(accessToken, { period, size: 30 }, abort.signal)
      .then((res) => !abort.signal.aborted && setResult({ period, items: res.items }))
      .catch(() => !abort.signal.aborted && setResult({ period, items: null }))
    return () => abort.abort()
  }, [accessToken, period])

  if (result?.period !== period) return <ActivityIndicator style={styles.loading} color={COLORS.primary} />
  if (!result.items) return <Text style={styles.empty}>불러오지 못했어요. 기간을 다시 골라 주세요.</Text>
  return (
    <FlatList
      data={withoutHiddenAuthors(result.items, hidden)}
      keyExtractor={(post) => String(post.id)}
      renderItem={({ item, index }) => <PostListItem post={item} rank={index + 1} boardLabel={boardFromApi(item.board)?.name} onPress={onOpen} />}
      contentContainerStyle={[styles.list, { paddingBottom: tabInset + SPACING.xxl }]}
      ListEmptyComponent={<Text style={styles.empty}>이 기간에 뜬 글이 없어요.</Text>}
    />
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: GLASS_BASE },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  body: { flex: 1 },
  list: { paddingHorizontal: SPACING.md, gap: SPACING.sm },
  loading: { padding: SPACING.xxl },
  empty: { ...TYPE.callout, color: COLORS.textTertiary, textAlign: 'center', padding: SPACING.xxl },
})

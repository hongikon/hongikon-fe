import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE, GLASS_SURFACE } from '../constants/glass'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SPACING } from '../constants/spacing'
import { FONTS, TYPE } from '../constants/typography'
import { boardFromApi } from '../constants/communityBoards'
import type { PostSummary, TrendingKeyword } from '../apis/communityPosts'
import IconButton from '../components/common/IconButton'
import RetryableError from '../components/common/RetryableError'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import { HOME_COLORS } from '../components/community/home/homeColors'
import { useCommunitySearch } from '../hooks/community/useCommunitySearch'
import { formatPostTime } from '../utils/community/posts'
import { highlightParts } from '../utils/community/home'
import { INPUT_TINT } from '../lib/webFocusStyle'
import { useFocusRing, NO_INNER_OUTLINE } from '../hooks/common/useFocusRing'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunitySearch'>

function Highlighted({ text, query, style, lines }: { text: string; query: string; style: object; lines: number }) {
  return (
    <Text style={style} numberOfLines={lines}>
      {highlightParts(text, query).map((part, i) =>
        part.hit ? (
          <Text key={i} style={styles.mark}>
            {part.text}
          </Text>
        ) : (
          part.text
        ),
      )}
    </Text>
  )
}

function TrendRow({ k, onPress }: { k: TrendingKeyword; onPress: () => void }) {
  return (
    <Pressable style={styles.trendRow} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${k.rank}위 ${k.word} 검색`}>
      <Text style={[styles.trendRank, k.rank <= 3 && { color: HOME_COLORS.live }]}>{k.rank}</Text>
      <Text style={styles.trendWord} numberOfLines={1}>
        {k.word}
      </Text>
      {k.trend === 'NEW' ? (
        <Text style={styles.new}>NEW</Text>
      ) : (
        <Text style={[styles.arrow, { color: k.trend === 'UP' ? HOME_COLORS.up : k.trend === 'DOWN' ? HOME_COLORS.down : '#C4C4C4' }]}>
          {k.trend === 'UP' ? '▲' : k.trend === 'DOWN' ? '▼' : '–'}
        </Text>
      )}
    </Pressable>
  )
}

/**
 * 커뮤니티 검색(시안 v2 검색 ①②). 검색 전: 최근 검색(기기)·지금 뜨는 키워드 1~10위. 결과: 모든 학생 게시판의 글, 찾은 말을 칠한다.
 * 결과는 학생 게시판 글이라 학교 인증이 필요하다(StudentOnlyGate). 캠퍼스 제보·공지 찾기는 아직 없다.
 */
export default function CommunitySearchScreen({ navigation, route }: Props) {
  const s = useCommunitySearch(route.params?.q)
  const ring = useFocusRing()
  const searching = s.query.length > 0

  const openPost = (post: PostSummary) => {
    const board = boardFromApi(post.board)
    if (board) navigation.navigate('CommunityPost', { boardId: board.id, postId: post.id })
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={[styles.bar, layoutStyles.readable]}>
        <IconButton icon="chevron-back" onPress={() => navigation.goBack()} accessibilityLabel="뒤로 가기" />
        <View style={[styles.input, ring.ring]}>
          <Ionicons name="search" size={18} color={searching ? COLORS.primary : COLORS.textTertiary} />
          <TextInput
            {...INPUT_TINT}
            {...ring.inputProps}
            style={[styles.inputText, NO_INNER_OUTLINE]}
            value={s.input}
            onChangeText={s.setInput}
            placeholder="학교 이야기 검색"
            placeholderTextColor={COLORS.textTertiary}
            autoFocus={!route.params?.q}
            returnKeyType="search"
            onSubmitEditing={() => s.submit()}
            maxLength={20}
            accessibilityLabel="검색어"
          />
          {s.input ? (
            <Pressable onPress={s.clear} hitSlop={8} accessibilityRole="button" accessibilityLabel="검색어 지우기">
              <Ionicons name="close-circle" size={18} color="#BBBBBB" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!searching ? (
        <ScrollView contentContainerStyle={[styles.idle, layoutStyles.readable]} keyboardShouldPersistTaps="handled">
          {s.recent.items.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>최근 검색</Text>
                <Pressable onPress={s.recent.clear} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.sectionHint}>전체 지우기</Text>
                </Pressable>
              </View>
              <View style={styles.recentWrap}>
                {s.recent.items.map((q) => (
                  <View key={q} style={styles.recentChip}>
                    <Pressable onPress={() => s.submit(q)} accessibilityRole="button" accessibilityLabel={`${q} 다시 검색`}>
                      <Text style={styles.recentText}>{q}</Text>
                    </Pressable>
                    <Pressable onPress={() => s.recent.remove(q)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${q} 지우기`}>
                      <Ionicons name="close" size={14} color={COLORS.textTertiary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          {s.trending.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>지금 뜨는 키워드</Text>
              </View>
              {s.trending.map((k) => (
                <TrendRow key={k.word} k={k} onPress={() => s.submit(k.word)} />
              ))}
            </View>
          ) : null}
          <View style={styles.section}>
            <Text style={styles.scopeNote}>학생 게시판(정보·자유·질문·장터·모집·분실물·작업)의 제목과 내용에서 찾아요.</Text>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.flex}>
          <StudentOnlyGate boardName="검색한">
            {s.loading && !s.items ? (
              <View style={styles.center}>
                <ActivityIndicator color={COLORS.primary} />
              </View>
            ) : s.error ? (
              <View style={styles.center}>
                <RetryableError message={s.error.message} isNetworkError={s.error.network} onRetry={s.retry} />
              </View>
            ) : (
              <FlatList
                style={layoutStyles.readable}
                data={s.items ?? []}
                keyExtractor={(p) => String(p.id)}
                onEndReached={() => void s.loadMore()}
                onEndReachedThreshold={0.4}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={<Text style={styles.count}>‘{s.query}’ 검색 결과</Text>}
                ListEmptyComponent={<Text style={styles.noResult}>찾는 글이 없어요. 다른 말로 찾아보세요.</Text>}
                renderItem={({ item }) => (
                  <Pressable style={({ pressed }) => [styles.result, pressed && styles.pressed]} onPress={() => openPost(item)} accessibilityRole="button">
                    <Text style={styles.resultBoard}>{boardFromApi(item.board)?.name ?? ''}</Text>
                    <Highlighted text={item.title} query={s.query} style={styles.resultTitle} lines={1} />
                    {item.excerpt ? <Highlighted text={item.excerpt} query={s.query} style={styles.resultExcerpt} lines={2} /> : null}
                    <Text style={styles.resultMeta}>
                      {item.authorName} · {formatPostTime(item.createdAt)}
                      {item.commentCount > 0 ? ` · 댓글 ${item.commentCount}` : ''}
                      {item.likeCount > 0 ? ` · 불꽃 ${item.likeCount}` : ''}
                    </Text>
                  </Pressable>
                )}
              />
            )}
          </StudentOnlyGate>
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: GLASS_BASE },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
  bar: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, paddingHorizontal: SPACING.sm, paddingVertical: SPACING.sm },
  input: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    ...GLASS_SURFACE,
    borderWidth: 1.5,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  // 웹은 입력칸에 브라우저 기본 포커스 테두리가 생겨 둥근 칸과 겹친다 — 칸 자체가 포커스 표시라 지운다.
  inputText: { flex: 1, ...TYPE.body, fontSize: 16, color: COLORS.textPrimary, paddingVertical: 0, outlineWidth: 0 },
  idle: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xxxl },
  section: { marginTop: SPACING.xl },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: SPACING.sm },
  sectionTitle: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.textPrimary },
  sectionHint: { ...TYPE.caption, fontSize: 13, color: COLORS.textTertiary },
  recentWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    ...GLASS_SURFACE,
  },
  recentText: { ...TYPE.body, fontSize: 14, color: COLORS.textPrimary },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, height: 42, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  trendRank: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.primary, width: 20 },
  trendWord: { ...TYPE.body, color: COLORS.textPrimary, flex: 1 },
  arrow: { fontFamily: FONTS.bold, fontSize: 11 },
  new: { fontFamily: FONTS.bold, fontSize: 9, color: COLORS.white, backgroundColor: HOME_COLORS.live, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 5, overflow: 'hidden' },
  scopeNote: { ...TYPE.caption, fontSize: 13, lineHeight: 19, color: COLORS.textTertiary },
  count: { ...TYPE.caption, fontSize: 13, color: COLORS.textTertiary, paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm, paddingBottom: SPACING.xs },
  noResult: { ...TYPE.callout, color: COLORS.textTertiary, textAlign: 'center', padding: SPACING.xxl },
  result: { marginHorizontal: SPACING.md, marginTop: SPACING.sm, padding: SPACING.lg, gap: 3, borderRadius: 18, ...GLASS_SURFACE },
  pressed: { opacity: 0.75 },
  resultBoard: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.primary },
  resultTitle: { ...TYPE.subhead, fontSize: 16, lineHeight: 22, color: COLORS.textPrimary },
  resultExcerpt: { ...TYPE.callout, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  resultMeta: { ...TYPE.caption, color: COLORS.textTertiary, marginTop: 4 },
  mark: { backgroundColor: '#DCDBFF', color: COLORS.primary, fontFamily: FONTS.bold },
})

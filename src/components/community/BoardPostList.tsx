import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { SPACING } from '../../constants/spacing'
import type { CommunityBoard } from '../../constants/communityBoards'
import type { PostSummary } from '../../apis/communityPosts'
import { usePostList } from '../../hooks/community/usePostList'
import { useTabBarInset } from '../../hooks/common/useTabBarInset'
import EmptyState from '../common/EmptyState'
import RetryableError from '../common/RetryableError'
import Button from '../common/Button'
import PostListItem from './PostListItem'

interface Props {
  board: CommunityBoard
  onOpenPost: (post: PostSummary) => void
  onWrite: () => void
}

/** 게시판 안: 글 목록(당겨서 새로고침, 끝까지 내리면 다음 페이지). StudentOnlyGate 안에서만 그린다. */
export default function BoardPostList({ board, onOpenPost, onWrite }: Props) {
  const { items, loaded, refreshing, loadingMore, error, reload, loadMore } = usePostList(board.id)
  const tabInset = useTabBarInset()

  if (!loaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    )
  }
  if (error && items.length === 0) {
    return (
      <View style={styles.center}>
        <RetryableError message={error.message} isNetworkError={error.network} onRetry={() => void reload()} retrying={refreshing} />
      </View>
    )
  }
  return (
    <FlatList
      data={items}
      keyExtractor={(post) => String(post.id)}
      renderItem={({ item }) => <PostListItem post={item} onPress={onOpenPost} />}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={refreshing && items.length > 0} onRefresh={() => void reload()} tintColor={COLORS.primary} />}
      contentContainerStyle={[styles.list, { paddingBottom: tabInset + SPACING.xxl }]}
      ListEmptyComponent={
        <EmptyState
          icon={board.icon}
          message="아직 글이 없어요"
          description={`${board.name} 게시판의 첫 글을 써 보세요.`}
          action={<Button label="글쓰기" onPress={onWrite} />}
        />
      }
      ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footer} color={COLORS.primary} /> : null}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
  list: { flexGrow: 1 },
  footer: { paddingVertical: SPACING.lg },
})

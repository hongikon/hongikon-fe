import { useCallback, useMemo } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SPACING } from '../constants/spacing'
import { FONTS, TYPE } from '../constants/typography'
import { findCommunityBoard } from '../constants/communityBoards'
import type { PostComment } from '../apis/communityPosts'
import ScreenHeader from '../components/common/ScreenHeader'
import IconButton from '../components/common/IconButton'
import OfficialBadge from '../components/common/OfficialBadge'
import RetryableError from '../components/common/RetryableError'
import Chip from '../components/common/Chip'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import PostCommentItem from '../components/community/PostCommentItem'
import ModerationMenu from '../components/map/report/ModerationMenu'
import { usePostDetail } from '../hooks/community/usePostDetail'
import { formatPostTime } from '../utils/community/posts'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityPost'>

const COMMENT_MAX = 500

/** 글 상세: 본문·공감, 댓글·답글(익명 선택), 내 글이면 고치기·지우기, 남의 글·댓글이면 ⋮(숨기기·신고). */
export default function CommunityPostScreen({ navigation, route }: Props) {
  const board = findCommunityBoard(route.params.boardId)
  const goBack = useCallback(() => navigation.goBack(), [navigation])
  const d = usePostDetail({ postId: route.params.postId, onGone: goBack })
  const post = d.post

  // 최상위 댓글 뒤에 답글을 이어 붙여 한 목록으로 그린다.
  const rows = useMemo(
    () => d.comments.flatMap((c) => [{ comment: c, reply: false }, ...(c.replies ?? []).map((r) => ({ comment: r, reply: true }))]),
    [d.comments],
  )
  const openMenu = useCallback((comment: PostComment) => d.setMenu({ kind: 'comment', comment }), [d])
  const menuTarget = d.menu?.kind === 'post' ? post : d.menu?.kind === 'comment' ? d.menu.comment : null

  const headerRight = post ? (
    post.isMine ? (
      <View style={styles.headerActions}>
        <IconButton icon="create-outline" onPress={() => navigation.navigate('CommunityWrite', { boardId: board.id, postId: post.id })} accessibilityLabel="글 고치기" />
        <IconButton icon="trash-outline" onPress={() => void d.removePost()} accessibilityLabel="글 지우기" />
      </View>
    ) : (
      <IconButton icon="ellipsis-vertical" onPress={() => d.setMenu({ kind: 'post' })} accessibilityLabel="글 메뉴" />
    )
  ) : undefined

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={board.name} onBack={goBack} card style={layoutStyles.readable} right={headerRight} />
      <StudentOnlyGate boardName={board.name}>
        {!post ? (
          <View style={styles.center}>
            {d.loadError ? (
              <RetryableError message={d.loadError.message} isNetworkError={d.loadError.network} onRetry={() => void d.reload()} />
            ) : (
              <ActivityIndicator color={COLORS.primary} />
            )}
          </View>
        ) : (
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <FlatList
              style={layoutStyles.readable}
              data={rows}
              keyExtractor={(row) => String(row.comment.id)}
              renderItem={({ item }) => (
                <PostCommentItem
                  comment={item.comment}
                  reply={item.reply}
                  onReply={d.setReplyTo}
                  onDelete={(c) => void d.removeComment(c)}
                  onOpenMenu={openMenu}
                />
              )}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <View style={styles.post}>
                  <Text style={styles.title}>{post.title}</Text>
                  <View style={styles.meta}>
                    <Text style={styles.metaText}>{post.authorName}</Text>
                    {post.authorOfficial ? <OfficialBadge /> : null}
                    <Text style={styles.metaText}>
                      · {formatPostTime(post.createdAt)}
                      {post.editedAt ? ' · 수정됨' : ''}
                    </Text>
                  </View>
                  <Text style={styles.content} selectable>
                    {post.content}
                  </Text>
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() => void d.toggleLike()}
                      disabled={post.isMine}
                      style={[styles.likeButton, post.likedByMe && styles.likeOn]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: post.likedByMe, disabled: post.isMine }}
                      accessibilityLabel={`공감 ${post.likeCount}`}
                    >
                      <Ionicons name={post.likedByMe ? 'heart' : 'heart-outline'} size={16} color={post.likedByMe ? COLORS.white : COLORS.primary} />
                      <Text style={[styles.likeText, post.likedByMe && styles.likeTextOn]}>공감 {post.likeCount}</Text>
                    </Pressable>
                    <Text style={styles.metaText}>댓글 {post.commentCount}</Text>
                  </View>
                </View>
              }
              ListEmptyComponent={<Text style={styles.noComments}>첫 댓글을 남겨 보세요.</Text>}
            />
            {d.notice ? <Text style={styles.notice}>{d.notice}</Text> : null}
            <View style={[styles.composer, layoutStyles.readable]}>
              {d.replyTo ? (
                <View style={styles.replyBanner}>
                  <Text style={styles.replyText} numberOfLines={1}>
                    {d.replyTo.authorName}님에게 답글
                  </Text>
                  <IconButton icon="close" size={16} onPress={() => d.setReplyTo(null)} accessibilityLabel="답글 취소" color={COLORS.textTertiary} />
                </View>
              ) : null}
              <View style={styles.inputRow}>
                <Chip label="익명" role="checkbox" selected={d.anonymous} onPress={() => d.setAnonymous(!d.anonymous)} accessibilityLabel="익명으로 댓글 달기" />
                <TextInput
                  style={styles.input}
                  placeholder={d.replyTo ? '답글을 입력하세요' : '댓글을 입력하세요'}
                  placeholderTextColor={COLORS.textTertiary}
                  value={d.draft}
                  onChangeText={d.setDraft}
                  maxLength={COMMENT_MAX}
                  multiline
                  accessibilityLabel="댓글 입력"
                />
                <IconButton
                  icon="send"
                  onPress={() => void d.sendComment()}
                  accessibilityLabel="댓글 보내기"
                  color={d.draft.trim() && !d.sending ? COLORS.primary : COLORS.textTertiary}
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        )}
      </StudentOnlyGate>
      <ModerationMenu
        visible={d.menu !== null}
        onClose={() => d.setMenu(null)}
        target={d.menu?.kind === 'comment' ? '댓글' : '글'}
        canHide={!!menuTarget?.authorKey}
        onHide={d.hideMenuAuthor}
        flagged={menuTarget?.flaggedByMe ?? false}
        beforeFlag={() => true}
        onFlag={(reason) => void d.flag(reason)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
  headerActions: { flexDirection: 'row' },
  post: { backgroundColor: COLORS.white, padding: SPACING.lg, gap: SPACING.sm, marginBottom: SPACING.sm },
  title: { ...TYPE.title, color: COLORS.textPrimary },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  metaText: { ...TYPE.caption, color: COLORS.textTertiary },
  content: { ...TYPE.body, fontSize: 16, lineHeight: 24, color: COLORS.textPrimary, marginTop: SPACING.xs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.sm },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  likeOn: { backgroundColor: COLORS.primary },
  likeText: { ...TYPE.label, fontSize: 13, color: COLORS.primary },
  likeTextOn: { color: COLORS.white },
  noComments: { ...TYPE.callout, color: COLORS.textTertiary, textAlign: 'center', padding: SPACING.xxl },
  notice: { ...TYPE.callout, color: COLORS.white, backgroundColor: COLORS.textPrimary, textAlign: 'center', padding: SPACING.sm },
  composer: {
    backgroundColor: COLORS.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
  },
  replyBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  replyText: { ...TYPE.caption, fontFamily: FONTS.medium, color: COLORS.textSecondary, flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  input: {
    flex: 1,
    maxHeight: 100,
    minHeight: 40,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.fill,
    ...TYPE.body,
    color: COLORS.textPrimary,
  },
})

import { useRef, useState } from 'react'
import { useCallback, useMemo } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE, GLASS_TINT } from '../constants/glass'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SPACING } from '../constants/spacing'
import { FONTS, TYPE } from '../constants/typography'
import { findCommunityBoard } from '../constants/communityBoards'
import type { PostComment } from '../apis/communityPosts'
import ScreenHeader from '../components/common/ScreenHeader'
import IconButton from '../components/common/IconButton'
import FlameIcon from '../components/common/FlameIcon'
import AskAnswerCard from '../components/community/AskAnswerCard'
import { commentRows } from '../utils/community/commentRows'
import OfficialBadge from '../components/common/OfficialBadge'
import RetryableError from '../components/common/RetryableError'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import PostCommentItem from '../components/community/PostCommentItem'
import ModerationMenu from '../components/map/report/ModerationMenu'
import { usePostDetail } from '../hooks/community/usePostDetail'
import { formatPostTime } from '../utils/community/posts'
import { INPUT_TINT } from '../lib/webFocusStyle'
import { useFocusRing, NO_INNER_OUTLINE } from '../hooks/common/useFocusRing'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityPost'>

const COMMENT_MAX = 500

/** 글 상세: 본문·공감, 댓글·답글(익명 선택), 내 글이면 고치기·지우기, 남의 글·댓글이면 ⋮(숨기기·신고). */
export default function CommunityPostScreen({ navigation, route }: Props) {
  const board = findCommunityBoard(route.params.boardId)
  const goBack = useCallback(() => navigation.goBack(), [navigation])
  const inputRef = useRef<TextInput>(null)
  const ring = useFocusRing()
  const [openedThreads, setOpenedThreads] = useState<ReadonlySet<number>>(new Set())
  const d = usePostDetail({ postId: route.params.postId, onGone: goBack })
  const post = d.post

  // 최상위 댓글 뒤에 답글을 이어 붙여 한 목록으로 그린다.
  const rows = commentRows(d.comments, openedThreads)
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
      <StudentOnlyGate boardName={board.name} openToAll={!board.studentOnly}>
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
                  moreReplies={item.more?.count}
                  onShowReplies={() => item.more && setOpenedThreads(new Set([...openedThreads, item.more.rootId]))}
                  onReply={(c) => {
                    d.setReplyTo(c)
                    inputRef.current?.focus()
                  }}
                  onDelete={(c) => void d.removeComment(c)}
                  onLike={(c) => void d.toggleCommentLike(c)}
                  onOpenMenu={openMenu}
                />
              )}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <>
                <View style={styles.post}>
                  <Text style={styles.title}>{post.title}</Text>
                  <View style={styles.meta}>
                    <Text style={styles.metaText}>{post.authorName}</Text>
                    {post.authorOfficial ? <OfficialBadge /> : null}
                    <Text style={styles.metaText}>
                      · {formatPostTime(post.createdAt)}
                      {post.editedAt ? ' · 수정됨' : ''} · 조회 {post.viewCount}
                    </Text>
                    {post.buildingName && post.buildingId != null ? (
                      <Pressable
                        onPress={() => navigation.navigate('CommunityBuilding', { buildingId: post.buildingId!, buildingName: post.buildingName! })}
                        hitSlop={6}
                        accessibilityRole="link"
                        accessibilityLabel={`${post.buildingName} 건물 게시판 보기`}
                        style={styles.buildingLink}
                      >
                        <Ionicons name="business-outline" size={12} color={COLORS.primary} />
                        <Text style={styles.buildingLinkText}>{post.buildingName}</Text>
                      </Pressable>
                    ) : null}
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
                      accessibilityLabel={`불꽃 ${post.likeCount}`}
                    >
                      <FlameIcon variant={post.likedByMe ? 'full' : 'outline'} size={18} />
                      <Text style={styles.likeText}>불꽃 {post.likeCount}</Text>
                    </Pressable>
                    <View style={styles.commentCount}>
                      <Ionicons name="chatbubble-outline" size={15} color={COLORS.textTertiary} />
                      <Text style={styles.metaText}>댓글 {post.commentCount}</Text>
                    </View>
                  </View>
                </View>
                  {post.autoAnswer ? <AskAnswerCard answer={post.autoAnswer} /> : null}
                </>
              }
              ListEmptyComponent={<Text style={styles.noComments}>{post.autoAnswer ? '학생들의 답도 기다려요.' : '첫 댓글을 남겨 보세요.'}</Text>}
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
                <TextInput
                  {...INPUT_TINT}
                  ref={inputRef}
                  {...ring.inputProps}
                  style={[styles.input, ring.ring, NO_INNER_OUTLINE]}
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
  container: { flex: 1, backgroundColor: GLASS_BASE },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxl },
  headerActions: { flexDirection: 'row' },
  post: { marginHorizontal: SPACING.md, marginTop: SPACING.sm, marginBottom: SPACING.md, padding: SPACING.lg, gap: SPACING.sm, borderRadius: RADIUS.lg, backgroundColor: COLORS.white },
  title: { ...TYPE.title, color: COLORS.textPrimary },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  buildingLink: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 22, borderRadius: RADIUS.pill, backgroundColor: COLORS.primarySoft },
  buildingLinkText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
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
    backgroundColor: GLASS_TINT,
  },
  likeOn: { borderWidth: 1.5, borderColor: COLORS.fire },
  likeText: { ...TYPE.label, fontSize: 13, color: COLORS.primary },
  commentCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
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
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: COLORS.fill,
    ...TYPE.body,
    color: COLORS.textPrimary,
  },
})

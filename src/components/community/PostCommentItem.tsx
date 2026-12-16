import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../constants/colors'
import { RADIUS, SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import type { PostComment } from '../../apis/communityPosts'
import { formatPostTime } from '../../utils/community/posts'
import FlameIcon from '../common/FlameIcon'
import OfficialBadge from '../common/OfficialBadge'
import IconButton from '../common/IconButton'

interface Props {
  comment: PostComment
  reply?: boolean
  onReply: (comment: PostComment) => void
  onDelete: (comment: PostComment) => void
  onLike: (comment: PostComment) => void
  /** 접힌 답글이 있으면 이 줄 아래에 '답글 N개 더 보기'. */
  moreReplies?: number
  onShowReplies?: () => void
  onOpenMenu: (comment: PostComment) => void
}

/** 게시판 댓글 한 개(답글은 들여 쓴다). 자리 표시(지운·숨긴 최상위 댓글)는 문구만. */
function PostCommentItem({ comment, reply = false, onReply, onDelete, onLike, onOpenMenu, moreReplies, onShowReplies }: Props) {
  if (comment.placeholder) {
    return (
      <View style={[styles.row, reply && styles.reply]}>
        <Text style={styles.placeholder}>{comment.placeholder === 'HIDDEN' ? '숨겨진 댓글이에요' : '삭제된 댓글이에요'}</Text>
      </View>
    )
  }
  return (
    <>
    <View style={[styles.row, reply && styles.reply]}>
      <View style={styles.head}>
        <Text style={styles.name} numberOfLines={1}>
          {comment.authorName}
        </Text>
        {comment.byPostAuthor && comment.authorName !== '글쓴이' ? <Text style={styles.authorTag}>글쓴이</Text> : null}
        {comment.authorOfficial ? <OfficialBadge /> : null}
        <Text style={styles.time}>{formatPostTime(comment.createdAt)}</Text>
        <View style={styles.spacer} />
        {comment.isMine ? (
          <IconButton icon="trash-outline" size={16} onPress={() => onDelete(comment)} accessibilityLabel="댓글 지우기" color={COLORS.textTertiary} />
        ) : (
          <IconButton icon="ellipsis-vertical" size={16} onPress={() => onOpenMenu(comment)} accessibilityLabel="댓글 메뉴" color={COLORS.textTertiary} />
        )}
      </View>
      <Text style={styles.content}>{comment.content}</Text>
      <View style={styles.footer}>
        <Pressable
          onPress={() => onLike(comment)}
          disabled={comment.isMine}
          style={({ pressed }) => [styles.react, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityState={{ selected: comment.likedByMe, disabled: comment.isMine }}
          accessibilityLabel={`불꽃 ${comment.likeCount}`}
          hitSlop={8}
        >
          <FlameIcon variant={comment.likedByMe ? 'full' : 'outline'} size={15} />
          <Text style={[styles.reactText, comment.likedByMe && styles.reactOn]}>{comment.likeCount}</Text>
        </Pressable>
        {!reply ? (
          <Pressable onPress={() => onReply(comment)} style={({ pressed }) => [styles.react, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="답글 달기" hitSlop={8}>
            <Ionicons name="return-down-forward-outline" size={15} color={COLORS.textTertiary} />
            <Text style={styles.reactText}>답글</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
    {moreReplies ? (
      <Pressable onPress={onShowReplies} style={styles.more} accessibilityRole="button" hitSlop={6}>
        <Text style={styles.moreText}>답글 {moreReplies}개 더 보기</Text>
      </Pressable>
    ) : null}
    </>
  )
}

export default memo(PostCommentItem)

const styles = StyleSheet.create({
  row: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: SPACING.xs,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.white,
  },
  reply: { marginLeft: SPACING.xxl },
  more: { marginLeft: SPACING.xxl + SPACING.md, marginBottom: SPACING.md, alignSelf: 'flex-start' },
  moreText: { ...TYPE.caption, fontFamily: FONTS.semibold, color: COLORS.primary },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, minHeight: 32 },
  name: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.textPrimary, flexShrink: 1 },
  authorTag: { fontFamily: FONTS.semibold, fontSize: 11, color: COLORS.primary, paddingHorizontal: 6, paddingVertical: 1, borderRadius: RADIUS.sm, overflow: 'hidden', backgroundColor: COLORS.fill },
  time: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textTertiary },
  spacer: { flex: 1 },
  content: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 22, color: COLORS.textPrimary },
  footer: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg, marginTop: SPACING.xs },
  react: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.6 },
  reactText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textTertiary },
  reactOn: { color: COLORS.primary },
  placeholder: { ...TYPE.callout, color: COLORS.textTertiary },
})

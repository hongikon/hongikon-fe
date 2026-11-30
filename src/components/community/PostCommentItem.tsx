import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import type { PostComment } from '../../apis/communityPosts'
import { formatPostTime } from '../../utils/community/posts'
import OfficialBadge from '../common/OfficialBadge'
import IconButton from '../common/IconButton'

interface Props {
  comment: PostComment
  reply?: boolean
  onReply: (comment: PostComment) => void
  onDelete: (comment: PostComment) => void
  onOpenMenu: (comment: PostComment) => void
}

/** 게시판 댓글 한 개(답글은 들여 쓴다). 자리 표시(지운·숨긴 최상위 댓글)는 문구만. */
function PostCommentItem({ comment, reply = false, onReply, onDelete, onOpenMenu }: Props) {
  if (comment.placeholder) {
    return (
      <View style={[styles.row, reply && styles.reply]}>
        <Text style={styles.placeholder}>{comment.placeholder === 'HIDDEN' ? '숨겨진 댓글이에요' : '삭제된 댓글이에요'}</Text>
      </View>
    )
  }
  return (
    <View style={[styles.row, reply && styles.reply]}>
      <View style={styles.head}>
        <Text style={[styles.name, comment.byPostAuthor && styles.postAuthor]} numberOfLines={1}>
          {comment.authorName}
          {comment.byPostAuthor && comment.authorName !== '글쓴이' ? ' (글쓴이)' : ''}
        </Text>
        {comment.authorOfficial ? <OfficialBadge /> : null}
        <Text style={styles.time}>{formatPostTime(comment.createdAt)}</Text>
        <View style={styles.spacer} />
        {comment.isMine ? (
          <Pressable onPress={() => onDelete(comment)} accessibilityRole="button" accessibilityLabel="댓글 지우기" hitSlop={8}>
            <Text style={styles.action}>지우기</Text>
          </Pressable>
        ) : (
          <IconButton icon="ellipsis-vertical" size={16} onPress={() => onOpenMenu(comment)} accessibilityLabel="댓글 메뉴" color={COLORS.textTertiary} />
        )}
      </View>
      <Text style={styles.content}>{comment.content}</Text>
      {!reply ? (
        <Pressable onPress={() => onReply(comment)} accessibilityRole="button" accessibilityLabel="답글 달기" hitSlop={8}>
          <Text style={styles.action}>답글</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export default memo(PostCommentItem)

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  reply: { paddingLeft: SPACING.xxxl, backgroundColor: COLORS.fill },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  name: { ...TYPE.label, fontSize: 13, color: COLORS.textPrimary, flexShrink: 1 },
  postAuthor: { color: COLORS.primary },
  time: { ...TYPE.caption, color: COLORS.textTertiary },
  spacer: { flex: 1 },
  content: { ...TYPE.body, color: COLORS.textPrimary },
  action: { ...TYPE.caption, fontFamily: FONTS.medium, color: COLORS.textSecondary },
  placeholder: { ...TYPE.callout, color: COLORS.textTertiary },
})

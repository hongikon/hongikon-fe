import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../constants/colors'
import { SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import type { PostSummary } from '../../apis/communityPosts'
import { formatPostTime } from '../../utils/community/posts'
import OfficialBadge from '../common/OfficialBadge'

interface Props {
  post: PostSummary
  onPress: (post: PostSummary) => void
  /** 여러 게시판을 섞어 보일 때(커뮤니티 첫 화면) 제목 위에 게시판 이름. */
  boardLabel?: string
}

/** 게시판 목록 한 줄: 제목, 본문 앞부분, 작성자·시각·공감·댓글 수. 배지 대신 글자와 선(community-tab-plan 7장 디자인). */
function PostListItem({ post, onPress, boardLabel }: Props) {
  return (
    <Pressable
      onPress={() => onPress(post)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${post.title}, ${post.authorName}, 공감 ${post.likeCount}, 댓글 ${post.commentCount}`}
    >
      {boardLabel ? <Text style={styles.board}>{boardLabel}</Text> : null}
      <Text style={styles.title} numberOfLines={1}>
        {post.title}
      </Text>
      {post.excerpt ? (
        <Text style={styles.excerpt} numberOfLines={2}>
          {post.excerpt}
        </Text>
      ) : null}
      <View style={styles.meta}>
        <Text style={styles.metaText} numberOfLines={1}>
          {post.authorName}
        </Text>
        {post.authorOfficial ? <OfficialBadge /> : null}
        <Text style={styles.metaText}>· {formatPostTime(post.createdAt)}</Text>
        <View style={styles.spacer} />
        {post.likeCount > 0 ? (
          <View style={styles.count}>
            <Ionicons name="heart-outline" size={13} color={COLORS.textTertiary} />
            <Text style={styles.metaText}>{post.likeCount}</Text>
          </View>
        ) : null}
        {post.commentCount > 0 ? (
          <View style={styles.count}>
            <Ionicons name="chatbubble-outline" size={13} color={COLORS.primary} />
            <Text style={[styles.metaText, styles.commentCount]}>{post.commentCount}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  )
}

export default memo(PostListItem)

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  pressed: { backgroundColor: COLORS.fill },
  board: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.primary },
  title: { ...TYPE.subhead, fontSize: 16, lineHeight: 22, color: COLORS.textPrimary },
  excerpt: { ...TYPE.callout, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginTop: SPACING.xxs },
  metaText: { ...TYPE.caption, color: COLORS.textTertiary },
  spacer: { flex: 1 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: SPACING.sm },
  commentCount: { color: COLORS.primary, fontFamily: FONTS.medium },
})

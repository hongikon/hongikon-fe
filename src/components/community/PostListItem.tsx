import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../constants/colors'
import { RADIUS } from '../../constants/spacing'
import { FONTS } from '../../constants/typography'
import type { PostSummary } from '../../apis/communityPosts'
import { formatPostTime } from '../../utils/community/posts'
import FlameIcon from '../common/FlameIcon'
import ListCard from '../common/ListCard'
import OfficialBadge from '../common/OfficialBadge'

interface Props {
  post: PostSummary
  onPress: (post: PostSummary) => void
  /** 여러 게시판을 섞어 보일 때(커뮤니티 첫 화면) 위 줄에 게시판 이름. */
  boardLabel?: string
  /** '지금 뜨는 게시글'의 순위(1부터). */
  rank?: number
}

/**
 * 글 한 편의 카드. 공지 카드와 같은 틀(ListCard): 위 줄(순위·게시판·작성자 / 시각), 제목, 본문 앞부분, 아래 줄(불꽃·댓글·조회).
 * 첫 화면·게시판·검색이 같은 모양.
 */
function PostListItem({ post, onPress, boardLabel, rank }: Props) {
  return (
    <ListCard
      onPress={() => onPress(post)}
      accessibilityLabel={`${post.title}, ${post.authorName}, 불꽃 ${post.likeCount}, 조회 ${post.viewCount}, 댓글 ${post.commentCount}`}
      topLeft={
        <>
          {rank ? <Text style={[styles.rank, rank <= 3 && styles.rankTop]}>{rank}</Text> : null}
          {boardLabel ? <Text style={styles.board}>{boardLabel}</Text> : null}
          <Text style={styles.author} numberOfLines={1}>
            {post.authorName}
          </Text>
          {post.authorOfficial ? <OfficialBadge /> : null}
        </>
      }
      topRight={<Text style={styles.time}>{formatPostTime(post.createdAt)}</Text>}
      title={post.title}
      preview={post.excerpt || undefined}
      footer={
        <>
          <View style={styles.count}>
            <FlameIcon variant={post.likeCount > 0 ? 'full' : 'outline'} size={14} />
            <Text style={styles.countText}>{post.likeCount}</Text>
          </View>
          <View style={styles.count}>
            <Ionicons name="chatbubble-outline" size={13} color={COLORS.textTertiary} />
            <Text style={styles.countText}>{post.commentCount}</Text>
          </View>
          <View style={styles.count}>
            <Ionicons name="eye-outline" size={14} color={COLORS.textTertiary} />
            <Text style={styles.countText}>{post.viewCount}</Text>
          </View>
        </>
      }
    />
  )
}

export default memo(PostListItem)

const styles = StyleSheet.create({
  rank: { minWidth: 20, height: 20, borderRadius: 10, overflow: 'hidden', textAlign: 'center', lineHeight: 20, fontFamily: FONTS.bold, fontSize: 12, color: COLORS.textSecondary, backgroundColor: COLORS.fill },
  rankTop: { color: COLORS.white, backgroundColor: COLORS.primary },
  board: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, overflow: 'hidden', backgroundColor: COLORS.fill },
  author: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textSecondary, flexShrink: 1 },
  time: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textTertiary },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3, marginRight: 14 },
  countText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textTertiary },
})

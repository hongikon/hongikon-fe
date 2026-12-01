import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../../constants/colors'
import { FONTS } from '../../../constants/typography'
import { COMMUNITY_BOARDS } from '../../../constants/communityBoards'
import { formatDateTime, formatMemberRef, formatRelative } from '../../format'
import { useCommentModeration } from '../../hooks/comments/useCommentModeration'
import { updateCommunityStatus } from '../../api'
import type { AdminFlaggedCommunityItem } from '../../types'
import { Badge, Button, Card, ConfirmBar, InlineError, useAdminHost, type Tone } from '../../ui'
import {
  COMMENT_ACTION_META,
  commentActionLabel,
  commentActionsFor,
  commentStatusLabel,
  flagCountLabel,
  flagReasonsText,
  type CommentAction,
} from '../../utils/comments/commentModeration'
import { CommentReasonFields } from '../comments/CommentReasonFields'

interface Props {
  item: AdminFlaggedCommunityItem
  handled: CommentAction | null
  onDone: (updated: AdminFlaggedCommunityItem, action: CommentAction) => void
}

function boardName(board: string): string {
  return COMMUNITY_BOARDS.find((b) => b.id === board.toLowerCase())?.name ?? board
}

/**
 * 신고된 게시판 글·댓글 카드(신고 댓글 카드와 같은 모양·처리). 익명 글이어도 운영진에겐 실제 작성자(표시 이름·회원 번호)를 보이고
 * '익명으로 씀' 배지를 붙인다. 숨김·삭제는 사유를 받아 작성자에게 알린다(서버 PostModerationPushDispatcher).
 */
export function FlaggedCommunityCard({ item, handled, onDone }: Props) {
  const app = useAdminHost() === 'app'
  const noun = item.kind === 'POST' ? '글' : '댓글'
  const { pending, busy, error, confirming, setConfirming, reason, setReason, run, onPress } = useCommentModeration<AdminFlaggedCommunityItem>(
    item,
    app,
    onDone,
    (id, status, withReason) => updateCommunityStatus(item.kind, id, status, withReason),
    noun,
  )

  const reasons = flagReasonsText(item.flagReasons)
  const author = formatMemberRef(item.authorDisplayName, item.authorMemberCode, item.authorId)
  const statusTone: Tone = item.status === 'VISIBLE' ? 'success' : item.status === 'HIDDEN' ? 'warning' : 'neutral'
  const actions = commentActionsFor(item)

  return (
    <Card style={[styles.card, handled && styles.cardHandled]}>
      <View style={styles.top}>
        <View style={styles.badges}>
          <Badge label={item.kind === 'POST' ? '게시글' : item.parentId ? '답글' : '댓글'} tone="info" />
          <Badge label={commentStatusLabel(item.status, !!handled)} tone={statusTone} />
          <Badge label={flagCountLabel(item, !!handled)} tone={handled ? 'neutral' : 'danger'} />
          {item.anonymous ? <Badge label="익명으로 씀" tone="neutral" /> : null}
          {handled ? <Badge label={`방금 ${COMMENT_ACTION_META[handled].done}`} tone="info" /> : null}
        </View>
        <Text style={styles.meta}>#{item.id}</Text>
      </View>

      <Text style={styles.postLine} numberOfLines={1}>
        {boardName(item.board)} 게시판 · <Text style={styles.postTitle}>{item.postTitle}</Text>
        {item.kind === 'COMMENT' ? ` · 글 #${item.postId}` : ''}
      </Text>
      <Text selectable style={styles.content} numberOfLines={item.kind === 'POST' ? 8 : undefined}>
        {item.content}
      </Text>

      <View style={styles.facts}>
        {reasons ? <Text style={styles.fact}>사유 {reasons}</Text> : null}
        <Text style={styles.fact}>
          작성자 <Text style={styles.factStrong}>{author}</Text>
        </Text>
        <Text style={styles.fact}>
          작성 {formatDateTime(item.createdAt)} ({formatRelative(item.createdAt)})
        </Text>
        {item.lastFlaggedAt ? <Text style={styles.fact}>마지막 신고 {formatRelative(item.lastFlaggedAt)}</Text> : null}
      </View>

      {confirming ? (
        <ConfirmBar
          message={
            confirming === 'hide'
              ? `이 ${noun}을 숨길까요? 앱에서 바로 내려가고, 나중에 다시 공개할 수 있습니다. 작성자에게 사유와 이의 제기 안내가 알림으로 갑니다.`
              : `이 ${noun}을 삭제할까요? 앱에서 내려가며 작성자에게 사유와 이의 제기 안내가 알림으로 갑니다.`
          }
          confirmLabel={COMMENT_ACTION_META[confirming].label}
          danger
          busy={pending === confirming}
          onCancel={() => setConfirming(null)}
          onConfirm={() => run(confirming, reason)}
        >
          <CommentReasonFields reason={reason} onChangeReason={setReason} busy={busy} app={app} />
        </ConfirmBar>
      ) : actions.length > 0 ? (
        <View style={styles.actions}>
          {actions.map((action) => (
            <Button
              key={action}
              label={commentActionLabel(item, action)}
              onPress={() => onPress(action)}
              loading={pending === action}
              disabled={busy}
              variant={action === 'keep' || action === 'restore' ? 'primary' : action === 'delete' ? 'ghost' : 'secondary'}
              small
            />
          ))}
        </View>
      ) : null}
      {error ? <InlineError message={error} /> : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  cardHandled: { opacity: 0.7, borderStyle: 'dashed' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flexShrink: 1 },
  meta: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textSecondary },
  postLine: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textSecondary },
  postTitle: { fontFamily: FONTS.medium, color: COLORS.textPrimary },
  content: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 22, color: COLORS.textPrimary },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  fact: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textSecondary },
  factStrong: { fontFamily: FONTS.medium, color: COLORS.textPrimary },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 6 },
})

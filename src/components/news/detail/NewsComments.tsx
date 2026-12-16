import { useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { COLORS } from '../../../constants/colors'
import { GLASS_SURFACE } from '../../../constants/glass'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'
import { useNewsComments } from '../../../hooks/community/useNewsComments'
import { useSchoolVerificationStatus } from '../../../hooks/auth/useSchoolVerificationStatus'
import { commentRows } from '../../../utils/community/commentRows'
import IconButton from '../../common/IconButton'
import Button from '../../common/Button'
import ModerationMenu from '../../map/report/ModerationMenu'
import PostCommentItem from '../../community/PostCommentItem'
import SchoolVerificationModal from '../../settings/SchoolVerificationModal'
import { INPUT_TINT } from '../../../lib/webFocusStyle'
import { useFocusRing, NO_INNER_OUTLINE } from '../../../hooks/common/useFocusRing'

/** 서버 PostComment.MAX_LENGTH 와 같다. */
const COMMENT_MAX = 500

/** 학교 공지 아래 댓글. 학교 인증한 학생만 읽고 쓴다. */
export default function NewsComments({ newsId }: { newsId: number }) {
  const school = useSchoolVerificationStatus()
  const verified = school.status?.verified === true
  const c = useNewsComments(newsId, verified)
  const [verifyVisible, setVerifyVisible] = useState(false)
  const inputRef = useRef<TextInput>(null)
  const ring = useFocusRing()
  const [openedThreads, setOpenedThreads] = useState<ReadonlySet<number>>(new Set())

  // 서버에 학교 인증 API 가 아직 없으면(배포 전) 댓글 칸을 그리지 않는다.
  if (school.apiMissing) return null

  if (!verified) {
    return (
      <View style={styles.section}>
        <Text style={styles.title}>댓글</Text>
        <Text style={styles.empty}>{school.isGuest ? '로그인하고 학교 인증을 하면 댓글을 볼 수 있어요.' : '학교 인증한 학생만 댓글을 보고 쓸 수 있어요.'}</Text>
        {!school.isGuest && school.status ? (
          <>
            <Button label="학교 계정으로 인증하기" onPress={() => setVerifyVisible(true)} />
            <SchoolVerificationModal
              visible={verifyVisible}
              onClose={() => setVerifyVisible(false)}
              current={school.status}
              onVerified={school.setVerified}
            />
          </>
        ) : null}
      </View>
    )
  }

  const rows = commentRows(c.comments, openedThreads)

  return (
    <View style={styles.section}>
      <Text style={styles.title}>댓글 {c.count}</Text>
      {rows.length === 0 ? <Text style={styles.empty}>첫 댓글을 남겨 보세요.</Text> : null}
      <View style={styles.list}>
        {rows.map(({ comment, reply, more }) => (
          <PostCommentItem
            key={comment.id}
            comment={comment}
            reply={reply}
            moreReplies={more?.count}
            onShowReplies={() => more && setOpenedThreads(new Set([...openedThreads, more.rootId]))}
            onReply={(x) => {
              c.setReplyTo(x)
              inputRef.current?.focus()
            }}
            onDelete={(x) => void c.remove(x)}
            onLike={(x) => void c.like(x)}
            onOpenMenu={c.setMenu}
          />
        ))}
      </View>
      {c.notice ? <Text style={styles.notice}>{c.notice}</Text> : null}
      {c.replyTo ? (
        <Pressable onPress={() => c.setReplyTo(null)} accessibilityRole="button">
          <Text style={styles.replying}>{c.replyTo.authorName}님에게 답글 · 취소</Text>
        </Pressable>
      ) : null}
      <View style={styles.inputRow}>
        <TextInput
          {...INPUT_TINT}
          ref={inputRef}
          {...ring.inputProps}
          style={[styles.input, ring.ring, NO_INNER_OUTLINE]}
          placeholder={c.replyTo ? '답글을 입력하세요' : '댓글을 입력하세요'}
          placeholderTextColor={COLORS.textTertiary}
          value={c.draft}
          onChangeText={c.setDraft}
          maxLength={COMMENT_MAX}
          multiline
          accessibilityLabel="댓글 입력"
        />
        <IconButton icon="send" onPress={() => void c.send()} accessibilityLabel="댓글 보내기" color={c.draft.trim() && !c.sending ? COLORS.primary : COLORS.textTertiary} />
      </View>
      <ModerationMenu
        visible={c.menu !== null}
        onClose={() => c.setMenu(null)}
        target="댓글"
        canHide={!!c.menu?.authorKey}
        onHide={c.hideMenuAuthor}
        flagged={c.menu?.flaggedByMe ?? false}
        beforeFlag={() => true}
        onFlag={(reason) => void c.flag(reason)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: SPACING.xl, paddingTop: SPACING.lg, gap: SPACING.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border },
  title: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.textPrimary },
  empty: { ...TYPE.callout, color: COLORS.textTertiary },
  list: { marginHorizontal: -SPACING.md },
  notice: { ...TYPE.caption, color: COLORS.textSecondary },
  replying: { ...TYPE.caption, color: COLORS.textSecondary },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  input: { flex: 1, minHeight: 40, maxHeight: 100, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, ...GLASS_SURFACE, ...TYPE.body, color: COLORS.textPrimary },
})

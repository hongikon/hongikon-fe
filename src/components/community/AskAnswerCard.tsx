import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { GLASS_SURFACE } from '../../constants/glass'
import { SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import type { PostDetail } from '../../apis/communityPosts'
import FlameIcon from '../common/FlameIcon'

/** 질문 글의 첫 답: 물어보기가 학교 안내에서 찾은 내용. 우리 불꽃 아이콘을 단다. */
export default function AskAnswerCard({ answer }: { answer: NonNullable<PostDetail['autoAnswer']> }) {
  const url = answer.linkUrl && /^https:\/\//.test(answer.linkUrl) ? answer.linkUrl : null
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <FlameIcon variant="hot" size={16} />
        </View>
        <Text style={styles.name}>물어보기</Text>
        <Text style={styles.badge}>AI 안내</Text>
      </View>
      <Text style={styles.answer} selectable>
        {answer.answer}
      </Text>
      {url ? (
        <Pressable onPress={() => void Linking.openURL(url)} accessibilityRole="link" hitSlop={8}>
          <Text style={styles.link} numberOfLines={1}>
            {answer.linkTitle ?? '학교 안내 원문'} ›
          </Text>
        </Pressable>
      ) : null}
      <Text style={styles.note}>학교 안내를 바탕으로 자동으로 쓴 답이라 틀릴 수 있어요. 중요한 일은 원문을 확인하세요.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { marginHorizontal: SPACING.md, marginBottom: SPACING.sm, padding: SPACING.lg, gap: SPACING.sm, borderRadius: 16, ...GLASS_SURFACE, borderWidth: 1, borderColor: COLORS.fire },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  avatar: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary },
  name: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.primary },
  badge: { ...TYPE.caption, fontSize: 11, color: COLORS.textTertiary },
  answer: { ...TYPE.body, lineHeight: 23, color: COLORS.textPrimary },
  link: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  note: { ...TYPE.caption, fontSize: 11, color: COLORS.textTertiary },
})

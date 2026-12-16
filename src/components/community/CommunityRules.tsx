import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'

const RULES = [
  '불법 촬영물·성착취물, 마약·도박·사기 등 범죄에 관한 글은 올릴 수 없어요.',
  '다른 사람의 개인정보를 드러내거나, 비방·혐오·괴롭힘·사칭을 하면 안 돼요.',
  '광고·홍보·다단계·투자 권유 글은 올릴 수 없어요.',
  '어긴 글은 숨기거나 지우고, 이용을 제한할 수 있어요. 익명 글도 운영을 위해 작성자 정보는 남아요.',
]

/** 글쓰기 화면 아래의 작은 이용수칙. */
export default function CommunityRules() {
  const [open, setOpen] = useState(false)
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>링크·연락처·욕설은 올릴 수 없어요. 글을 올리면 커뮤니티 이용수칙을 지키는 데 동의하게 돼요. 글은 10분에 3개, 하루 20개까지 쓸 수 있어요.</Text>
      <Pressable onPress={() => setOpen(!open)} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.link}>{open ? '이용수칙 접기' : '이용수칙 보기'}</Text>
      </Pressable>
      {open
        ? RULES.map((rule) => (
            <Text key={rule} style={styles.text}>
              · {rule}
            </Text>
          ))
        : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.xs, paddingTop: SPACING.sm, paddingBottom: SPACING.xl },
  text: { ...TYPE.caption, fontSize: 11, lineHeight: 17, color: COLORS.textTertiary },
  link: { ...TYPE.caption, fontSize: 11, fontFamily: FONTS.semibold, color: COLORS.textSecondary, textDecorationLine: 'underline' },
})

import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { GLASS_SURFACE, GLASS_TINT } from '../../../constants/glass'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'

interface Props {
  guest: boolean
  onPress: () => void
}

/** 게시판 위에 한 번만 보이는 잠금 안내(학교 인증 전). 한 줄짜리 유리 카드 — 게스트는 로그인, 회원은 학교 인증으로. */
export default function JoinStudentCard({ guest, onPress }: Props) {
  const action = guest ? '로그인' : '인증하기'
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`게시판은 홍익대 학생만 볼 수 있어요. 학교 계정 ${action}`}
    >
      <View style={styles.icon}>
        <Ionicons name="lock-closed" size={16} color={COLORS.primary} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>홍익대 학생 게시판</Text>
        <Text style={styles.body}>{guest ? '로그인하고 학교 계정으로 인증해요' : '학교 Gmail 로 한 번만 인증해요'}</Text>
      </View>
      <View style={styles.pill}>
        <Text style={styles.pillText}>{action}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: 20, ...GLASS_SURFACE },
  pressed: { opacity: 0.8 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: GLASS_TINT, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  title: { ...TYPE.subhead, color: COLORS.textPrimary },
  body: { ...TYPE.caption, color: COLORS.textSecondary },
  pill: { paddingHorizontal: SPACING.md, height: 32, borderRadius: RADIUS.pill, backgroundColor: COLORS.primary, justifyContent: 'center' },
  pillText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.white },
})

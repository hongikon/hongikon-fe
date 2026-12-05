import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../../constants/colors'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { TYPE } from '../../../constants/typography'
import Button from '../../common/Button'

interface Props {
  guest: boolean
  onPress: () => void
}

/** 새 글 자리에 보이는 안내(학교 인증 전). 게스트는 로그인, 회원은 학교 메일 인증으로. */
export default function JoinStudentCard({ guest, onPress }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>홍익대 학생끼리 이야기하는 곳이에요</Text>
      <Text style={styles.body}>
        {guest
          ? '로그인하고 학교 메일로 한 번만 인증하면 정보·자유·장터… 모든 게시판을 보고 쓸 수 있어요.'
          : '학교 메일(@g.hongik.ac.kr)로 한 번만 인증하면 모든 게시판을 보고 쓸 수 있어요.'}
      </Text>
      <Button label={guest ? '로그인하고 시작하기' : '학교 메일로 인증하기'} onPress={onPress} style={styles.button} />
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: SPACING.lg, borderRadius: RADIUS.lg, backgroundColor: COLORS.primarySoft, gap: SPACING.xs },
  title: { ...TYPE.headline, color: COLORS.primary },
  body: { ...TYPE.callout, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  button: { marginTop: SPACING.sm },
})

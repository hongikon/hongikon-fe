import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Button from '../../common/Button'
import ContentColumn from '../../common/ContentColumn'
import { COLORS } from '../../../constants/colors'
import { FONTS } from '../../../constants/typography'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { tabStyles } from './tabStyles'

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bullet}>
      <View style={styles.dot} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  )
}

/**
 * 물어보기 첫 사용 동의. 핵심 세 줄(AI 답·틀릴 수 있음·Anthropic 전송과 1년 보관·분석)만 먼저 보이고 나머지는 '자세히 보기'로 편다.
 * 방침이 동의의 근거로 삼는 내용(전송·1년 보관·운영진 분석)은 접히지 않는 세 줄 안에 둔다. 동의는 계정에 남는다(기기를 바꿔도 다시 묻지 않는다).
 */
export default function AskConsent({ topInset, onAccept }: { topInset: number; onAccept: () => void }) {
  const [more, setMore] = useState(false)
  return (
    <View style={[tabStyles.root, { paddingTop: topInset + SPACING.md }]}>
      <ScrollView contentContainerStyle={styles.consentScroll}>
        <ContentColumn>
          <View style={tabStyles.titleRow}>
            <Text style={tabStyles.title}>물어보기</Text>
            <Text style={tabStyles.beta}>BETA</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>시작하기 전에 확인해 주세요</Text>
            <Bullet text="학교 홈페이지 안내와 공지를 근거로 AI가 답해요. 틀릴 수 있으니 중요한 일정·조건은 원문 링크로 꼭 확인해 주세요." />
            <Bullet text="질문과 직전 대화는 Anthropic(미국)의 AI 서버로 암호화되어 전송돼요. 학번·연락처 같은 개인정보는 적지 말아 주세요." />
            <Bullet text="서비스 개선을 위해 질문·답을 1년 보관하고, 운영진이 이 기록을 분석할 때도 Anthropic의 AI 도구를 써요. 계정과 연결하지 않아요." />
            {more ? (
              <>
                <Bullet text="학교 홈페이지 안내·공지, 학식, 지도 정보 같은 공개된 정보만 찾아봐요. 내 제보·문의·계정 정보나 위치는 보지 않아요." />
                <Bullet text="'해결됐나요' 응답(과 고른 이유)도 같이 보관해요. 학번·전화번호·이메일 형태는 가려서 저장해요." />
                <Bullet text="답이 해결되지 않아 운영진에게 문의를 보내면, 그 문의와 함께 이 대화를 확인해요." />
                <Bullet text="동의하지 않아도 다른 기능은 그대로 쓸 수 있어요. 동의는 계정에 저장돼서 다른 기기에서는 다시 묻지 않아요." />
              </>
            ) : (
              <Pressable onPress={() => setMore(true)} accessibilityRole="button" hitSlop={8}>
                <Text style={styles.more}>자세히 보기</Text>
              </Pressable>
            )}
            <Text style={styles.powered}>Powered by Anthropic</Text>
          </View>
          <Button label="동의하고 시작하기" onPress={onAccept} />
        </ContentColumn>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  consentScroll: { paddingHorizontal: SPACING.lg, paddingBottom: 140, gap: SPACING.lg },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 12, marginBottom: SPACING.lg },
  cardTitle: { fontSize: 16, fontFamily: FONTS.semibold, color: COLORS.textPrimary },
  bullet: { flexDirection: 'row', gap: 8 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: COLORS.textTertiary, marginTop: 8 },
  more: { fontSize: 14, fontFamily: FONTS.semibold, color: COLORS.textSecondary, textDecorationLine: 'underline' },
  powered: { fontSize: 12, fontFamily: FONTS.regular, color: COLORS.textTertiary },
  bulletText: { flex: 1, fontSize: 14, lineHeight: 21, fontFamily: FONTS.regular, color: COLORS.textSecondary },
})

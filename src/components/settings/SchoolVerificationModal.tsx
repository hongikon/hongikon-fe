import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native'
import SwipeBackModal from '../common/SwipeBackModal'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context'
import { COLORS } from '../../constants/colors'
import { RADIUS, SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import ModalHeader, { ModalPanel } from './ModalHeader'
import ContentColumn from '../common/ContentColumn'
import Button from '../common/Button'
import SchoolGoogleButton, { isSchoolGoogleAvailable } from './SchoolGoogleButton'
import type { SchoolVerificationStatus } from '../../apis/schoolVerification'
import { useSchoolVerificationModal } from '../../hooks/settings/useSchoolVerificationModal'
import { claimSchoolGoogleResume } from '../../lib/schoolGoogleRedirect'

export interface SchoolVerificationModalProps {
  visible: boolean
  onClose: () => void
  /** 지금 인증 상태. 이미 인증했으면 인증한 계정만 보여 준다 — 바꿀 수 없다(서버 409). */
  current: SchoolVerificationStatus | null
  onVerified: (status: SchoolVerificationStatus) => void
}

/**
 * 학교 인증(커뮤니티 1단계). 학교 Google 계정(@g.hongik.ac.kr)으로 로그인해 확인한다.
 * 메일 주소는 서버에 저장하지 않는다(가린 주소·대조값만).
 */
export default function SchoolVerificationModal({ visible, onClose: closeFromParent, current, onVerified }: SchoolVerificationModalProps) {
  // 사파리 등 '이동 방식'으로 Google 에서 막 돌아왔으면(앱이 새로 로드됨) 부모가 열지 않았어도 창을 열어 이어서 확인한다.
  // 대기 결과는 한 번만 가져가므로 여러 인증 창이 있어도 하나만 열린다.
  const [resume] = useState(() => claimSchoolGoogleResume())
  const [resumeOpen, setResumeOpen] = useState(resume !== null)
  const shown = visible || resumeOpen
  const onClose = () => {
    setResumeOpen(false)
    closeFromParent()
  }
  const m = useSchoolVerificationModal({ visible: shown, onVerified, resume })

  return (
    <SwipeBackModal visible={shown} onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <ContentColumn>
            <ModalHeader title="학교 인증" onClose={onClose} />
            <ModalPanel>
              {current?.verified && !m.done ? (
                <View style={styles.successBox}>
                  <Ionicons name="school-outline" size={44} color={COLORS.primary} />
                  <Text style={styles.successTitle}>학교 인증을 마친 계정이에요</Text>
                  <Text style={styles.successText}>
                    {current.email ? `${current.email}\n` : ''}인증한 학교 계정은 바꿀 수 없어요. 바꿔야 하면 고객 지원으로 문의해 주세요.
                  </Text>
                  <Button label="확인" onPress={onClose} style={styles.successButton} />
                </View>
              ) : m.done ? (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle" size={44} color={COLORS.primary} />
                  <Text style={styles.successTitle}>학교 계정을 확인했어요</Text>
                  {m.verifiedEmail ? <Text style={styles.successText}>{m.verifiedEmail}</Text> : null}
                  <Button label="확인" onPress={onClose} style={styles.successButton} />
                </View>
              ) : (
                <ScrollView contentContainerStyle={styles.body}>
                  <View style={styles.intro}>
                    <Text style={styles.introText}>학교 Gmail(@g.hongik.ac.kr)로 홍익대 학생인지 확인해요. 커뮤니티에서 글·댓글을 쓰려면 필요해요.</Text>
                    <Text style={styles.introText}>한 학교 계정은 한 계정에만 인증할 수 있고 바꿀 수 없어요. 메일 주소는 저장하지 않아요.</Text>
                  </View>
                  {isSchoolGoogleAvailable() ? (
                    <SchoolGoogleButton
                      onToken={(idToken, nonce) => void m.verifyGoogle(idToken, nonce)}
                      onError={m.failGoogle}
                      disabled={m.busy}
                    />
                  ) : (
                    <Text style={styles.note}>앱에서는 아직 준비 중이에요. hongikon.com 에서 같은 계정으로 로그인해 인증해 주세요.</Text>
                  )}
                  {m.busy ? <ActivityIndicator color={COLORS.primary} /> : null}
                  {m.error !== null && <Text style={styles.validation}>{m.error}</Text>}
                </ScrollView>
              )}
            </ModalPanel>
          </ContentColumn>
        </SafeAreaView>
      </SafeAreaProvider>
    </SwipeBackModal>
  )
}

const styles = StyleSheet.create({
  // OfficialRequestModal 과 같은 모양: 회색 바탕 위 머리 카드와 둥근 흰 본문 판.
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: SPACING.lg, paddingVertical: 20, gap: 14 },
  intro: { gap: 8, marginBottom: 8, padding: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.fill },
  introText: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary },
  note: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary, textAlign: 'center' },
  validation: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.danger, textAlign: 'center' },
  successBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  successTitle: { ...TYPE.headline, color: COLORS.textPrimary },
  successText: { ...TYPE.callout, fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  successButton: { marginTop: 8 },
})

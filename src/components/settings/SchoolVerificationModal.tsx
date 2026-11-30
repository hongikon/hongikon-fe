import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import SwipeBackModal from '../common/SwipeBackModal'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context'
import { COLORS } from '../../constants/colors'
import { RADIUS, SPACING } from '../../constants/spacing'
import { FONTS, TYPE } from '../../constants/typography'
import RetryableError from '../common/RetryableError'
import ModalHeader, { ModalPanel } from './ModalHeader'
import ContentColumn from '../common/ContentColumn'
import Button from '../common/Button'
import Chip from '../common/Chip'
import TextField, { FieldLabel } from '../common/TextField'
import { SCHOOL_CODE_LENGTH, SCHOOL_EMAIL_DOMAINS, type SchoolVerificationStatus } from '../../apis/schoolVerification'
import { useSchoolVerificationModal } from '../../hooks/settings/useSchoolVerificationModal'

export interface SchoolVerificationModalProps {
  visible: boolean
  onClose: () => void
  /** 지금 인증 상태. 이미 인증했으면 인증한 메일만 보여 준다 — 인증한 계정은 메일을 바꿀 수 없다(서버 409). */
  current: SchoolVerificationStatus | null
  onVerified: (status: SchoolVerificationStatus) => void
}

/**
 * 학교 메일 인증(커뮤니티 1단계). 학교 메일 주소로 6자리 코드를 받아 확인한다.
 * 메일 주소는 서버가 코드를 보내는 데만 쓰고 저장하지 않는다(가린 주소·대조값만). 설계: docs/spec/school-verification-plan.md(작업 폴더)
 */
export default function SchoolVerificationModal({ visible, onClose, current, onVerified }: SchoolVerificationModalProps) {
  const m = useSchoolVerificationModal({ visible, onVerified })

  return (
    <SwipeBackModal visible={visible} onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <ContentColumn>
            <ModalHeader title="학교 인증" onClose={onClose} />
            <ModalPanel>
              {current?.verified && m.step !== 'done' ? (
                <View style={styles.successBox}>
                  <Ionicons name="school-outline" size={44} color={COLORS.primary} />
                  <Text style={styles.successTitle}>학교 인증을 마친 계정이에요</Text>
                  <Text style={styles.successText}>
                    {current.email ? `${current.email}\n` : ''}인증한 메일은 이 계정에 묶여 바꿀 수 없어요. 바꿔야 하면 고객 지원으로 문의해
                    주세요.
                  </Text>
                  <Button label="확인" onPress={onClose} style={styles.successButton} />
                </View>
              ) : m.step === 'done' ? (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle" size={44} color={COLORS.primary} />
                  <Text style={styles.successTitle}>학교 메일을 확인했어요</Text>
                  {m.verifiedEmail ? <Text style={styles.successText}>{m.verifiedEmail}</Text> : null}
                  <Button label="확인" onPress={onClose} style={styles.successButton} />
                </View>
              ) : (
                <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                  <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                    <View style={styles.intro}>
                      <Text style={styles.introText}>
                        홍익대 학생인지 학교 메일로 확인해요. 커뮤니티에서 글·댓글을 쓰려면 필요해요.
                      </Text>
                      <Text style={styles.introText}>
                        한 학교 메일은 한 계정에만 인증할 수 있고, 인증하면 이 계정에 묶여 바꿀 수 없어요(@g.hongik.ac.kr 과
                        @mail.hongik.ac.kr 은 아이디가 같으면 같은 메일로 봐요). 메일 주소는 코드를 보내는 데만 쓰고 저장하지 않아요.
                      </Text>
                    </View>

                    {m.step === 'email' ? (
                      <>
                        <FieldLabel>학교 메일</FieldLabel>
                        <View style={styles.domainRow} accessibilityRole="radiogroup">
                          {SCHOOL_EMAIL_DOMAINS.map((domain) => (
                            <Chip
                              key={domain}
                              label={domain === 'g.hongik.ac.kr' ? '학교 Gmail' : 'Office365'}
                              role="radio"
                              selected={m.domain === domain}
                              onPress={() => m.setDomain(domain)}
                              accessibilityLabel={`@${domain}`}
                            />
                          ))}
                        </View>
                        <View style={styles.emailRow}>
                          <TextField
                            style={styles.localField}
                            placeholder="아이디"
                            value={m.localPart}
                            onChangeText={m.setLocalPart}
                            maxLength={100}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="email-address"
                            textContentType="emailAddress"
                            autoComplete="email"
                            returnKeyType="send"
                            onSubmitEditing={() => void m.sendCode()}
                            invalid={m.validation !== null}
                            accessibilityLabel="학교 메일 아이디"
                          />
                          <Text style={styles.domainText}>@{m.domain}</Text>
                        </View>
                        <Text style={styles.note}>학교 Gmail은 학교 통합로그인 아이디와 같아요.</Text>
                      </>
                    ) : (
                      <>
                        <FieldLabel>인증 코드</FieldLabel>
                        <Text style={styles.sentText}>{m.sentTo} 으로 보낸 {SCHOOL_CODE_LENGTH}자리 숫자를 10분 안에 입력해 주세요.</Text>
                        <TextField
                          style={styles.codeField}
                          placeholder={'0'.repeat(SCHOOL_CODE_LENGTH)}
                          value={m.code}
                          onChangeText={m.setCode}
                          maxLength={SCHOOL_CODE_LENGTH}
                          keyboardType="number-pad"
                          textContentType="oneTimeCode"
                          autoComplete="one-time-code"
                          returnKeyType="done"
                          onSubmitEditing={() => void m.confirm()}
                          invalid={m.validation !== null}
                          accessibilityLabel="인증 코드"
                        />
                        <View style={styles.codeActions}>
                          <Button
                            label={m.resendIn > 0 ? `다시 받기 (${m.resendIn}초)` : '다시 받기'}
                            variant="ghost"
                            size="sm"
                            disabled={m.resendIn > 0 || m.busy}
                            onPress={() => void m.sendCode(true)}
                          />
                          <Button label="메일 주소 바꾸기" variant="ghost" size="sm" disabled={m.busy} onPress={m.changeEmail} />
                        </View>
                        <Text style={styles.note}>메일이 안 보이면 스팸함도 확인해 주세요.</Text>
                      </>
                    )}

                    {m.validation !== null && <Text style={styles.validation}>{m.validation}</Text>}
                    {m.submitError !== null && (
                      <RetryableError
                        style={styles.errorBox}
                        message={m.submitError.message}
                        isNetworkError={m.submitError.network}
                        onRetry={m.submitError.retryable ? () => void (m.step === 'email' ? m.sendCode() : m.confirm()) : undefined}
                        retrying={m.busy}
                      />
                    )}
                    {m.step === 'email' ? (
                      <Button label="코드 받기" onPress={() => void m.sendCode()} loading={m.busy} />
                    ) : (
                      <Button label="확인" onPress={() => void m.confirm()} loading={m.busy} />
                    )}
                  </ScrollView>
                </KeyboardAvoidingView>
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
  flex: { flex: 1 },
  body: { paddingHorizontal: SPACING.lg, paddingVertical: 20 },
  intro: { gap: 8, marginBottom: 22, padding: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.fill },
  introText: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary },
  domainRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  localField: { flex: 1 },
  domainText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textSecondary },
  sentText: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary, marginBottom: 10 },
  codeField: { marginBottom: 4, letterSpacing: 6, fontFamily: FONTS.semibold },
  codeActions: { flexDirection: 'row', gap: 4, marginBottom: 4 },
  note: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textTertiary, marginBottom: 16 },
  errorBox: { marginBottom: 12 },
  validation: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.danger, marginBottom: 12 },
  successBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  successTitle: { ...TYPE.headline, color: COLORS.textPrimary },
  successText: { ...TYPE.callout, fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  successButton: { marginTop: 8 },
})

import { useState, type ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { useAuth } from '../../contexts/AuthContext'
import { useSchoolVerificationStatus } from '../../hooks/auth/useSchoolVerificationStatus'
import { getErrorMessage, isNetworkError } from '../../apis/client'
import EmptyState from '../common/EmptyState'
import Button from '../common/Button'
import RetryableError from '../common/RetryableError'
import SchoolVerificationModal from '../settings/SchoolVerificationModal'

interface Props {
  /** 안내에 넣을 게시판 이름(예: '자유'). */
  boardName: string
  /** 누구나 게시판처럼 학교 인증 없이 로그인만 하면 되는 게시판. 게스트에게만 로그인 안내를 띄운다. */
  openToAll?: boolean
  children: ReactNode
}

/**
 * 학생 전용 게시판 입구. 학교 인증을 마친 사람만 children(게시판)을 보고, 아니면 "홍익대 학생만" 안내를 띄운다.
 * - 게스트: 로그인하러 가기(웰컴 화면 — logout() 이 게스트 상태를 지운다, 물어보기 탭과 같은 방식)
 * - 로그인·미인증: 학교 계정으로 인증하기 → 인증 창 → 끝나면 바로 게시판
 * 앱 안내일 뿐이라 서버의 글 API 도 같은 기준으로 막아야 한다.
 */
export default function StudentOnlyGate({ boardName, openToAll = false, children }: Props) {
  const { logout } = useAuth()
  const school = useSchoolVerificationStatus()
  const [modalVisible, setModalVisible] = useState(false)

  if (openToAll) {
    if (!school.isGuest) return <>{children}</>
    return (
      <EmptyState
        icon="person-circle-outline"
        message="로그인이 필요해요"
        description={`${boardName} 게시판은 로그인한 분이면 학교 인증 없이 보고 쓸 수 있어요.`}
        action={<Button label="로그인하러 가기" onPress={() => void logout()} />}
      />
    )
  }

  // 입구에서 방금 인증했으면 인증 창의 완료 화면을 닫을 때까지 창을 남겨 두고, 닫으면 게시판을 보인다.
  if (school.status?.verified && !modalVisible) return <>{children}</>

  const title = '홍익대 학생만 쓸 수 있는 게시판이에요'

  if (school.isGuest) {
    return (
      <EmptyState
        icon="school-outline"
        message={title}
        description={`${boardName} 게시판은 학교 계정으로 홍익대 학생임을 확인한 분만 보고 쓸 수 있어요. 먼저 로그인해 주세요.`}
        action={<Button label="로그인하러 가기" onPress={() => void logout()} />}
      />
    )
  }

  if (school.apiMissing) {
    return <EmptyState icon="construct-outline" message="게시판을 준비하고 있어요" description="곧 열게요." />
  }

  if (school.status === null) {
    if (school.error) {
      return (
        <View style={styles.center}>
          <RetryableError
            message={getErrorMessage(school.error, '인증 상태를 불러오지 못했어요.')}
            isNetworkError={isNetworkError(school.error)}
            onRetry={school.retry}
          />
        </View>
      )
    }
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    )
  }

  return (
    <>
      <EmptyState
        icon="school-outline"
        message={title}
        description={`${boardName} 게시판은 홍익대 학생만 보고 쓸 수 있어요. 학교 Gmail(@g.hongik.ac.kr)로 한 번만 인증하면 모든 게시판을 쓸 수 있어요.`}
        action={<Button label="학교 계정으로 인증하기" onPress={() => setModalVisible(true)} />}
      />
      <SchoolVerificationModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        current={school.status}
        onVerified={school.setVerified}
      />
    </>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
})

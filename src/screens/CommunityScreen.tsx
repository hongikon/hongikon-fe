import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { SPACING } from '../constants/spacing'
import { TYPE } from '../constants/typography'
import { COMMUNITY_BOARDS } from '../constants/communityBoards'
import TabHeaderCard from '../components/common/TabHeaderCard'
import ListRow from '../components/common/ListRow'
import { settingsStyles } from '../components/settings/screen/styles'
import { useTabBarInset } from '../hooks/common/useTabBarInset'
import { useSchoolVerificationStatus } from '../hooks/auth/useSchoolVerificationStatus'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityHome'>

/**
 * 커뮤니티 탭 첫 화면: 게시판 목록(docs/spec/community-tab-plan.md 11장).
 * 캠퍼스 게시판은 누구나(지금은 지도 제보로 보낸다), 나머지는 홍익대 학생 전용 — 들어가면 StudentOnlyGate 가 안내한다.
 */
export default function CommunityScreen({ navigation }: Props) {
  const tabInset = useTabBarInset()
  const verified = useSchoolVerificationStatus().status?.verified === true

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={[layoutStyles.readable, tabInset > 0 && { paddingBottom: tabInset }]}>
        <TabHeaderCard title="커뮤니티" />
        {!verified && (
          <Text style={styles.notice}>캠퍼스를 뺀 게시판은 학교 메일로 인증한 홍익대 학생만 쓸 수 있어요.</Text>
        )}
        <View style={settingsStyles.section}>
          {COMMUNITY_BOARDS.map((board, index) => (
            <ListRow
              key={board.id}
              icon={board.icon}
              iconTile
              label={board.name}
              description={board.description}
              value={board.studentOnly && !verified ? '학생 전용' : undefined}
              last={index === COMMUNITY_BOARDS.length - 1}
              onPress={() =>
                board.id === 'campus'
                  ? // 캠퍼스 게시판(지난 제보 목록)을 만들기 전까지는 지도 제보로 보낸다.
                    navigation.getParent()?.navigate('Map')
                  : navigation.navigate('CommunityBoard', { boardId: board.id })
              }
              accessibilityLabel={board.studentOnly && !verified ? `${board.name} 게시판, 학생 전용` : `${board.name} 게시판`}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1, backgroundColor: COLORS.background },
  notice: {
    ...TYPE.caption,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
  },
})

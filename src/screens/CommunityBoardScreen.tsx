import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { findCommunityBoard } from '../constants/communityBoards'
import ScreenHeader from '../components/common/ScreenHeader'
import IconButton from '../components/common/IconButton'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import BoardPostList from '../components/community/BoardPostList'
import { useSchoolVerificationStatus } from '../hooks/auth/useSchoolVerificationStatus'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityBoard'>

/** 게시판 하나: 학생 전용이라 StudentOnlyGate 를 지나야 글 목록이 보인다. 머리 오른쪽 연필 = 글쓰기(인증한 사람에게만). */
export default function CommunityBoardScreen({ navigation, route }: Props) {
  const board = findCommunityBoard(route.params.boardId)
  const verified = useSchoolVerificationStatus().status?.verified === true
  const write = () => navigation.navigate('CommunityWrite', { boardId: board.id })

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title={board.name}
        onBack={() => navigation.goBack()}
        card
        style={layoutStyles.readable}
        right={verified ? <IconButton icon="create-outline" onPress={write} accessibilityLabel="글쓰기" color={COLORS.primary} /> : undefined}
      />
      <View style={[styles.body, layoutStyles.readable]}>
        <StudentOnlyGate boardName={board.name}>
          <BoardPostList
            board={board}
            onWrite={write}
            onOpenPost={(post) => navigation.navigate('CommunityPost', { boardId: board.id, postId: post.id })}
          />
        </StudentOnlyGate>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { flex: 1 },
})

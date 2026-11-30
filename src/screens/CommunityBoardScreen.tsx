import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { findCommunityBoard } from '../constants/communityBoards'
import ScreenHeader from '../components/common/ScreenHeader'
import EmptyState from '../components/common/EmptyState'
import StudentOnlyGate from '../components/community/StudentOnlyGate'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityBoard'>

/** 게시판 하나. 학생 전용이면 StudentOnlyGate 로 감싼다. 글 목록·글쓰기는 서버 posts API 를 만든 뒤 채운다. */
export default function CommunityBoardScreen({ navigation, route }: Props) {
  const board = findCommunityBoard(route.params.boardId)
  const content = (
    <EmptyState icon={board.icon} message="아직 글이 없어요" description="글 목록과 글쓰기는 곧 열려요." />
  )

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={board.name} onBack={() => navigation.goBack()} card style={layoutStyles.readable} />
      <View style={[styles.body, layoutStyles.readable]}>
        {board.studentOnly ? <StudentOnlyGate boardName={board.name}>{content}</StudentOnlyGate> : content}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { flex: 1 },
})

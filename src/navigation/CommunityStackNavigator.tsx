import { createNativeStackNavigator } from '@react-navigation/native-stack'
import CommunityScreen from '../screens/CommunityScreen'
import CommunityBoardScreen from '../screens/CommunityBoardScreen'
import type { CommunityBoardId } from '../constants/communityBoards'

/**
 * 커뮤니티 탭 안의 스택(소식 탭과 같은 이유 — 게시판을 탭 안에서 열어야 하단 탭바가 남는다).
 * 게시판 목록 → 게시판. 학생 전용 게시판은 들어갈 때 StudentOnlyGate 가 학교 인증을 확인한다.
 */
export type CommunityStackParamList = {
  CommunityHome: undefined
  CommunityBoard: { boardId: CommunityBoardId }
}

const Stack = createNativeStackNavigator<CommunityStackParamList>()

export default function CommunityStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CommunityHome" component={CommunityScreen} />
      <Stack.Screen name="CommunityBoard" component={CommunityBoardScreen} options={{ animation: 'slide_from_right' }} />
    </Stack.Navigator>
  )
}

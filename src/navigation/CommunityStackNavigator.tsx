import { createNativeStackNavigator } from '@react-navigation/native-stack'
import CommunityScreen from '../screens/CommunityScreen'
import CommunityBoardScreen from '../screens/CommunityBoardScreen'
import CommunityPostScreen from '../screens/CommunityPostScreen'
import CommunityWriteScreen from '../screens/CommunityWriteScreen'
import CommunityHotScreen from '../screens/CommunityHotScreen'
import CommunityCampusScreen from '../screens/CommunityCampusScreen'
import CommunityBuildingScreen from '../screens/CommunityBuildingScreen'
import CommunitySearchScreen from '../screens/CommunitySearchScreen'
import type { CommunityBoardId } from '../constants/communityBoards'

/**
 * 커뮤니티 탭 안의 스택(소식 탭과 같은 이유 — 게시판을 탭 안에서 열어야 하단 탭바가 남는다).
 * 게시판 목록 → 게시판(글 목록) → 글 상세 / 글쓰기. 학생 전용 게시판은 들어갈 때 StudentOnlyGate 가 학교 인증을 확인한다.
 */
export type CommunityStackParamList = {
  CommunityHome: undefined
  CommunityBoard: { boardId: CommunityBoardId }
  CommunityHot: undefined
  CommunityCampus: undefined
  /** buildingId·buildingName 이 있으면 그 건물을 담고 바로 보여 준다(글 상세의 건물 이름 등에서). */
  CommunityBuilding: { buildingId?: number; buildingName?: string } | undefined
  CommunityPost: { boardId: CommunityBoardId; postId: number }
  /** postId 가 있으면 내 글 고치기. boardId 가 없으면(첫 화면 글쓰기 버튼) 글쓰기 화면에서 게시판을 고른다. */
  CommunityWrite: { boardId?: CommunityBoardId; postId?: number; buildingId?: number; buildingName?: string }
  /** q 가 있으면(지금 뜨는 키워드를 누름) 그 말로 바로 찾는다. */
  CommunitySearch: { q?: string } | undefined
}

const Stack = createNativeStackNavigator<CommunityStackParamList>()

export default function CommunityStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CommunityHome" component={CommunityScreen} />
      <Stack.Screen name="CommunityHot" component={CommunityHotScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CommunityCampus" component={CommunityCampusScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CommunityBuilding" component={CommunityBuildingScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CommunityBoard" component={CommunityBoardScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CommunityPost" component={CommunityPostScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="CommunityWrite" component={CommunityWriteScreen} initialParams={{}} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="CommunitySearch" component={CommunitySearchScreen} options={{ animation: 'fade' }} />
    </Stack.Navigator>
  )
}

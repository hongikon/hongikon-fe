import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { GLASS_BASE } from '../constants/glass'
import { layoutStyles } from '../constants/layout'
import { SPACING } from '../constants/spacing'
import { FONTS } from '../constants/typography'
import { boardFromApi } from '../constants/communityBoards'
import ScreenHeader from '../components/common/ScreenHeader'
import Chip from '../components/common/Chip'
import IconButton from '../components/common/IconButton'
import StudentOnlyGate from '../components/community/StudentOnlyGate'
import BoardPostList from '../components/community/BoardPostList'
import BuildingSelect from '../components/community/BuildingSelect'
import { useMyBuilding, MAX_SAVED_BUILDINGS, type PickedBuilding } from '../hooks/community/useMyBuilding'
import { useSchoolVerificationStatus } from '../hooks/auth/useSchoolVerificationStatus'
import { useTabBarInset } from '../hooks/common/useTabBarInset'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityBuilding'>

/**
 * 건물 게시판: 위쪽 칩 줄에 내가 담은 건물들이 있고, 칩을 누르면 그 건물을 태그한 모든 게시판의 글이 모인다.
 * "+ 건물" 칩으로 건물을 더 담고(목록에서 이미 담은 건물을 누르면 뺀다), 담은 건물은 기기에 남는다.
 * 학생 전용(StudentOnlyGate)이고, 글쓰기는 보던 건물이 미리 태그된다.
 */
export default function CommunityBuildingScreen({ navigation, route }: Props) {
  const mine = useMyBuilding()
  // 글 상세의 건물 이름 등에서 건물을 지정해 들어오면 그 건물을 담고 바로 보여 준다.
  const { buildingId: linkId, buildingName: linkName } = route.params ?? {}
  const { loaded, focus } = mine
  useEffect(() => {
    if (loaded && linkId !== undefined && linkName) focus({ id: linkId, name: linkName })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, linkId, linkName])
  const [choosing, setChoosing] = useState(false)
  // 고르는 창에서 체크해 둔 건물들. '확인'을 눌러야 적용된다.
  const [draft, setDraft] = useState<PickedBuilding[]>([])
  const openPicker = () => {
    setDraft(mine.list)
    setChoosing(true)
  }
  const toggle = (b: PickedBuilding) =>
    setDraft((d) => (d.some((x) => x.id === b.id) ? d.filter((x) => x.id !== b.id) : d.length >= MAX_SAVED_BUILDINGS ? d : [...d, b]))
  const confirm = () => {
    mine.apply(draft)
    setChoosing(false)
  }
  const verified = useSchoolVerificationStatus().status?.verified === true
  const tabInset = useTabBarInset()
  const building = mine.active
  const showPicker = mine.loaded && (choosing || !building)
  const changed = draft.length !== mine.list.length || draft.some((d) => !mine.list.some((x) => x.id === d.id))
  const write = () => building && navigation.navigate('CommunityWrite', { buildingId: building.id, buildingName: building.name })

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="건물"
        onBack={() => (showPicker && building ? setChoosing(false) : navigation.goBack())}
        card
        style={layoutStyles.readable}
        right={
          showPicker ? (
            <Pressable onPress={confirm} disabled={!changed || draft.length === 0} hitSlop={8} accessibilityRole="button" accessibilityLabel="확인" style={styles.confirm}>
              <Text style={[styles.confirmText, (!changed || draft.length === 0) && styles.confirmOff]}>확인</Text>
            </Pressable>
          ) : verified && building ? (
            <IconButton icon="create-outline" onPress={write} accessibilityLabel="글쓰기" color={COLORS.primary} />
          ) : undefined
        }
      />
      <View style={[styles.body, layoutStyles.readable]}>
        <StudentOnlyGate boardName="건물">
          {!mine.loaded ? (
            <View style={styles.center}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : showPicker ? (
            <View style={styles.flex}>
              <Text style={styles.lead}>어느 건물 이야기를 볼까요?</Text>
              <Text style={styles.sub}>여러 건물을 골라 두고 오른쪽 위 '확인'을 누르세요. ({draft.length}/{MAX_SAVED_BUILDINGS})</Text>
              <BuildingSelect selectedIds={draft.map((b) => b.id)} bottomInset={tabInset} onSelect={toggle} multiple />
            </View>
          ) : building ? (
            <View style={styles.flex}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsScroll}>
                {mine.list.map((b) => (
                  <Chip key={b.id} label={b.name} icon="business-outline" role="radio" selected={b.id === building.id} onPress={() => mine.select(b.id)} />
                ))}
                <Chip label="건물" icon="add" selected={false} onPress={openPicker} accessibilityLabel="건물 고르기" />
              </ScrollView>
              <BoardPostList
                key={building.id}
                buildingId={building.id}
                emptyName={building.name}
                onWrite={write}
                onOpenPost={(post) => {
                  const target = boardFromApi(post.board)
                  if (target) navigation.navigate('CommunityPost', { boardId: target.id, postId: post.id })
                }}
              />
            </View>
          ) : null}
        </StudentOnlyGate>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: GLASS_BASE },
  body: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lead: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.textPrimary, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  sub: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textSecondary, paddingHorizontal: SPACING.lg, paddingTop: 2 },
  confirm: { paddingHorizontal: SPACING.md, minHeight: 36, justifyContent: 'center' },
  confirmText: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.primary },
  confirmOff: { color: COLORS.textTertiary },
  chipsScroll: { flexGrow: 0 },
  chips: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, gap: SPACING.sm, alignItems: 'center' },
})

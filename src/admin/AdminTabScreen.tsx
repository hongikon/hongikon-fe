import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../constants/colors'
import { FONTS } from '../constants/typography'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SCREEN_GUTTER, SPACING } from '../constants/spacing'
import { LargeTitleHeader } from '../components/common/ScreenHeader'
import { useAdminOverview } from './AdminAccess'
import { getMockMode } from './api'
import { subscribeDevAdminCommand, useDevAdminIntent } from './devAdminMock'
import type { AdminSection } from './types'
import { ADMIN_COLORS, AdminHostProvider, AdminScrollProvider, type AdminScrollHandle } from './ui'
import DashboardScreen from './screens/DashboardScreen'
import ReportsScreen from './screens/ReportsScreen'
import FeedbackScreen from './screens/FeedbackScreen'
import UsersScreen from './screens/UsersScreen'
import ToolsScreen from './screens/ToolsScreen'

/**
 * 앱 하단 "관리" 탭. 웹 `/admin` 콘솔의 화면들을 그대로 쓰되, 앱 로그인 토큰으로 요청하고(AdminAccessProvider)
 * 폰 너비에 맞춰 그린다(`AdminHostProvider value="app"` → 44pt 버튼·확인 창·가로 필터).
 * 탭 자체는 관리자일 때만 TabNavigator 에 붙는다.
 */

const SECTIONS: { section: AdminSection; label: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { section: 'dashboard', label: '대시보드', icon: 'speedometer-outline' },
  { section: 'reports', label: '제보 검토', icon: 'flag-outline' },
  { section: 'feedback', label: '문의', icon: 'chatbox-ellipses-outline' },
  { section: 'users', label: '회원', icon: 'people-outline' },
  { section: 'tools', label: '운영 도구', icon: 'construct-outline' },
]

export default function AdminTabScreen() {
  const overview = useAdminOverview()
  const { refresh } = overview
  const [section, setSection] = useState<AdminSection>('dashboard')
  const scrollRef = useRef<ScrollView>(null)
  const scrollYRef = useRef(0)
  const scrollHandle = useMemo<AdminScrollHandle>(
    () => ({
      scrollBy: (dy) => scrollRef.current?.scrollTo({ y: Math.max(0, scrollYRef.current + dy), animated: true }),
    }),
    [],
  )

  // 탭에 들어올 때마다 다시 묻는다 — 권한이 회수됐으면 403 으로 탭이 닫히고, 배지 수도 맞춘다.
  useFocusEffect(
    useCallback(() => {
      refresh()
    }, [refresh]),
  )

  const navigate = useCallback((next: AdminSection) => {
    setSection(next)
    scrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [])

  // 개발 전용(목업 테스트 훅): 반려·정지 사유 입력을 열라는 요청이 오면 해당 섹션으로 옮긴다(`devAdminMock.ts`).
  useDevAdminIntent(
    () => true,
    (intent) => navigate(intent.kind === 'suspend' ? 'users' : 'reports'),
    { consume: false },
  )
  useEffect(
    () =>
      subscribeDevAdminCommand((command) => {
        const target = SECTIONS.find((item) => command.type === 'section' && item.section === command.value)
        if (target) navigate(target.section)
      }),
    [navigate],
  )

  const data = overview.data
  const badgeFor = (item: AdminSection): number => {
    if (!data) return 0
    if (item === 'reports') return data.reports.pending
    if (item === 'feedback') return data.feedback.open
    return 0
  }

  let content
  if (section === 'reports') content = <ReportsScreen onChanged={refresh} overview={data} />
  else if (section === 'users') content = <UsersScreen />
  else if (section === 'feedback') content = <FeedbackScreen onChanged={refresh} overview={data} />
  else if (section === 'tools') content = <ToolsScreen onChanged={refresh} />
  else content = <DashboardScreen overview={overview} onNavigate={navigate} />

  const mock = getMockMode()

  return (
    <AdminHostProvider value="app">
      <SafeAreaView style={styles.root} edges={['top']}>
        <LargeTitleHeader
          title="관리"
          style={layoutStyles.readable}
          right={
            mock ? (
              <View style={styles.mockBadge}>
                <Text style={styles.mockBadgeText}>목업 데이터</Text>
              </View>
            ) : undefined
          }
        />
        <View style={styles.navBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.nav}
            accessibilityRole="tablist"
          >
            {SECTIONS.map((item) => {
              const selected = item.section === section
              const badge = badgeFor(item.section)
              return (
                <Pressable
                  key={item.section}
                  onPress={() => navigate(item.section)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={badge > 0 ? `${item.label}, ${badge}건` : item.label}
                  style={({ pressed }) => [styles.navItem, selected && styles.navItemSelected, pressed && styles.pressed]}
                >
                  <Ionicons name={item.icon} size={16} color={selected ? COLORS.white : COLORS.textSecondary} />
                  <Text style={[styles.navText, selected && styles.navTextSelected]}>{item.label}</Text>
                  {badge > 0 ? (
                    <View style={[styles.navBadge, selected && styles.navBadgeSelected]}>
                      <Text style={[styles.navBadgeText, selected && styles.navBadgeTextSelected]}>
                        {badge > 99 ? '99+' : badge}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[styles.content, layoutStyles.readable]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          // iOS: 키보드가 올라오면 그만큼 아래 여백을 넣는다. 이것만으로는 입력칸 윗부분만 보이고 확인 버튼이 가려져서,
          // ConfirmBar 가 AdminScrollProvider 로 자기 전체(입력칸 + 버튼)를 키보드 위로 올린다(ui.tsx).
          automaticallyAdjustKeyboardInsets
          onScroll={(event) => {
            scrollYRef.current = event.nativeEvent.contentOffset.y
          }}
          scrollEventThrottle={16}
        >
          <AdminScrollProvider value={scrollHandle}>{content}</AdminScrollProvider>
        </ScrollView>
      </SafeAreaView>
    </AdminHostProvider>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  navBar: {
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  nav: { gap: SPACING.sm, paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  navItemSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pressed: { opacity: 0.75 },
  navText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textPrimary },
  navTextSelected: { fontFamily: FONTS.semibold, color: COLORS.white },
  navBadge: { minWidth: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: COLORS.danger, alignItems: 'center' },
  navBadgeSelected: { backgroundColor: COLORS.white },
  navBadgeText: { fontFamily: FONTS.bold, fontSize: 11, lineHeight: 20, color: COLORS.white },
  navBadgeTextSelected: { color: COLORS.primary },
  scroll: { flex: 1, backgroundColor: ADMIN_COLORS.pageBg },
  content: { padding: SCREEN_GUTTER, paddingBottom: SPACING.xxxl },
  mockBadge: {
    marginRight: SPACING.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: ADMIN_COLORS.warningBg,
  },
  mockBadgeText: { fontFamily: FONTS.semibold, fontSize: 11, color: ADMIN_COLORS.warning },
})

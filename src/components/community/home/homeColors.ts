import { COLORS } from '../../../constants/colors'

/**
 * 커뮤니티 첫 화면 머리 색(시안 v3 A1 — 옅은 라벤더, 12-05 사용자: 진한 남색이 너무 쨍함. 12-15: 유리 면이 보이게 중립 회색).
 * 다른 시안으로 바꾸려면 여기만: A2 차분한 남색 { bg: '#1E2148', … } / A3 흰 바탕 { bg: COLORS.white, … }.
 */
export const HOME_COLORS = {
  heroBg: '#F2F2F5',
  heroText: COLORS.textPrimary,
  heroSub: COLORS.textTertiary,
  searchBg: COLORS.white,
  chipBg: COLORS.white,
  live: COLORS.danger,
  up: '#E5484D',
  down: '#3B6FE0',
} as const

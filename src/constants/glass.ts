import { Platform, type ViewStyle } from 'react-native'

/**
 * 하단 탭 바(FloatingTabBar)와 같은 결의 유리 면 — 옅은 흰색, 가는 흰 테두리, 위 가장자리 반사광, 옅은 그림자.
 * 웹은 뒤를 흐리고, 네이티브는 흐림이 없어 조금 덜 투명하게.
 */
export const GLASS_SURFACE: ViewStyle = {
  backgroundColor: Platform.OS === 'web' ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.92)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.9)',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 8,
  elevation: 2,
  ...(Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(12px) saturate(160%)',
        boxShadow: 'inset 0 0.5px 0 rgba(255,255,255,0.9), 0 0 0 0.5px rgba(0,0,0,0.04), 0 2px 10px rgba(0,0,0,0.05)',
      } as ViewStyle)
    : null),
}

/** 유리 면이 떠 보이게 받치는 바닥색(중립 회색). */
export const GLASS_BASE = '#F2F2F5'
/** 눌린 자리·작은 알약(GlassLens 의 가라앉은 회색과 같다). */
export const GLASS_TINT = 'rgba(118,118,128,0.12)'

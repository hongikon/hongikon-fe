import { useCallback, useState } from 'react'
import { Platform, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { COLORS } from '../../constants/colors'

/** 알약·둥근 칸 안의 입력칸이 포커스를 받았는지. 칸 전체 테두리를 메인 컬러로 바꾸는 데 쓴다(입력칸 자체의 outline 은 끈다). */
export function useFocusRing() {
  const [focused, setFocused] = useState(false)
  const onFocus = useCallback(() => setFocused(true), [])
  const onBlur = useCallback(() => setFocused(false), [])
  /** 칸(View)에 얹는 스타일. */
  const ring: StyleProp<ViewStyle> = focused ? { borderColor: COLORS.primary, borderWidth: 1.5 } : null
  return { focused, ring, inputProps: { onFocus, onBlur } }
}

/** 칸 안쪽 입력칸에 얹는 스타일: 웹에서 입력칸 자체의 네모 outline 을 지운다(칸이 포커스 표시를 대신한다). */
export const NO_INNER_OUTLINE: StyleProp<TextStyle> = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : null

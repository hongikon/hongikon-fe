import { Platform } from 'react-native'
import { COLORS } from '../constants/colors'

const STYLE_ID = 'hk-focus-style'

/**
 * 웹 입력칸의 포커스 표시를 브랜드색으로 맞춘다. 검색칸·댓글칸·글쓰기 칸 등 모든 input·textarea 가 대상이라
 * 화면마다 따로 고치지 않아도 브라우저 기본 파란·검은 테두리가 나오지 않는다.
 * 색만 바꾸고(굵기·모양은 브라우저 기본), 화면이 따로 지정한 스타일이 이 규칙보다 우선한다.
 * 안드로이드·iOS 는 이 규칙이 없고, 각 TextInput 의 selectionColor 가 같은 색을 맡는다(`INPUT_TINT`).
 */
export function installWebFocusStyle(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  // :where() 로 우선순위를 0 으로 낮추고 <head> 맨 앞에 둔다 — 화면이 지정한 outlineWidth·outlineColor(오류 빨강, 알약 안쪽 입력칸의 outline 없음)가 항상 이긴다.
  style.textContent = `
    :where(input, textarea, [contenteditable="true"]):focus { outline-color: ${COLORS.primary}; }
    :where(input, textarea) { caret-color: ${COLORS.primary}; accent-color: ${COLORS.primary}; }
    ::selection { background: ${COLORS.primarySoft}; color: ${COLORS.primary}; }
  `
  document.head.insertBefore(style, document.head.firstChild)
}

/** 안드로이드·iOS TextInput 의 커서·선택 영역 색. 모든 입력칸에 같이 넘긴다. */
export const INPUT_TINT = { selectionColor: COLORS.primary, cursorColor: COLORS.primary } as const

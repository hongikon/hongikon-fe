/** 카드 사이 틈(한쪽). 넘기는 동안 카드끼리 붙어 보이지 않게. */
export const PAGE_GAP = 4;

/** 넘기기를 멈춘 뒤 이만큼 지나면 그 카드로 정한다(웹은 관성 끝 이벤트가 없어 스크롤 멈춤으로 판단한다). */
export const SETTLE_MS = 140;

/** 웹에서 마우스로 끌어 넘길 때(12-01 사용자 — PC 웹은 가로 스크롤 대신 누른 채 끌어 넘기기): 카드 폭의 이만큼 넘게 끌면 옆 카드로. */
export const DRAG_FLIP_RATIO = 0.15

/** 가로로 이만큼(px) 넘게 움직여야 끌기로 본다. 그 전까지는 누르기(X 버튼 등)다. */
export const DRAG_START_PX = 6

/**
 * 끌기를 놓았을 때 보일 카드. 카드 폭(page)의 DRAG_FLIP_RATIO 넘게 끌었으면 끈 방향으로 한 장 이상(멀리 끌면 그만큼)
 * 넘기고, 아니면 제자리. 왼쪽으로 끌면(dx < 0) 다음 카드다.
 */
export function dragTargetIndex(startIndex: number, dx: number, page: number, count: number): number {
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i))
  if (count <= 1 || page <= 0 || Math.abs(dx) <= page * DRAG_FLIP_RATIO) return clamp(startIndex)
  const steps = Math.max(1, Math.round(Math.abs(dx) / page))
  return clamp(startIndex + (dx < 0 ? steps : -steps))
}

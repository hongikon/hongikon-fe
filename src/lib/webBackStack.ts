import { Platform } from 'react-native'

/**
 * 웹 전용: 열린 창(모달)마다 방문 기록을 한 칸 쌓아, 브라우저 뒤로가기가 사이트를 나가지 않고 맨 위 창부터 닫게 한다.
 * 쌓는 칸은 지금 기록(state·주소)의 복사본이라 react-navigation 은 같은 화면으로 본다(state.id 가 같다).
 */
type Entry = { id: number; close: () => void }

const stack: Entry[] = []
let nextId = 0
/** 창을 버튼으로 닫아 우리가 부른 history.back() 의 popstate 는 건너뛴다. */
let ignore = 0
let listening = false

const marker = (): number | undefined => (window.history.state as { modal?: number } | null)?.modal

const push = (id: number) => window.history.pushState({ ...(window.history.state as object | null), modal: id }, '')

function onPopState() {
  if (ignore > 0) {
    ignore -= 1
    return
  }
  const top = stack[stack.length - 1]
  if (!top) return
  top.close()
  // 창이 닫기를 거절하면(처리 중 등) 다음 뒤로가기가 사이트를 나가지 않게 칸을 다시 쌓는다.
  setTimeout(() => {
    if (stack.includes(top) && marker() !== top.id) push(top.id)
  }, 100)
}

/** 창이 열릴 때 부른다. 돌려주는 함수는 창이 닫힐 때 부른다. 네이티브에서는 아무것도 하지 않는다. */
export function openWebBackEntry(close: () => void): () => void {
  if (Platform.OS !== 'web') return () => {}
  if (!listening) {
    window.addEventListener('popstate', onPopState)
    listening = true
  }
  const entry = { id: ++nextId, close }
  stack.push(entry)
  push(entry.id)
  return () => {
    const index = stack.indexOf(entry)
    if (index < 0) return
    stack.splice(index, 1)
    // 닫으면서 다른 화면으로 옮긴 경우(그쪽이 먼저 기록을 쌓는다)는 되돌리지 않는다.
    setTimeout(() => {
      if (marker() !== entry.id) return
      ignore += 1
      window.history.back()
    }, 0)
  }
}

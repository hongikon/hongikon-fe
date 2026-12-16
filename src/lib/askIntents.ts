import type { GreetingGuide } from '../utils/ask/askGreeting'

/** 다른 화면이 물어보기 탭에 "이 안내를 열어 달라"고 넘기는 한 번짜리 요청(지도의 mapIntents 와 같은 방식). */
let pending: GreetingGuide | null = null
const listeners = new Set<() => void>()

export function requestAskGuide(guide: GreetingGuide): void {
  pending = guide
  listeners.forEach((listener) => listener())
}

export function consumeAskGuide(): GreetingGuide | null {
  const guide = pending
  pending = null
  return guide
}

export function subscribeAskGuide(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

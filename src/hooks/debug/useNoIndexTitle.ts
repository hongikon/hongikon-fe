import { useEffect } from 'react'

/** 개발용 웹 화면: 검색에 안 잡히게 하고 탭 제목을 붙인다. */
export function useNoIndexTitle(title: string) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    document.title = `${title} | 홍익온`
    return () => {
      meta.remove()
    }
  }, [title])
}

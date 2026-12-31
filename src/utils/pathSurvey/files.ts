// 브라우저 도우미(웹 전용 화면): 파일로 저장, 복사, 파일 고르기.

/** 파일로 저장(다운로드). 웹이 아니면 false. */
export function downloadText(filename: string, text: string): boolean {
  const g = globalThis as any
  if (!g.document || !g.URL?.createObjectURL || !g.Blob) return false
  const url = g.URL.createObjectURL(new g.Blob([text], { type: `${filename.endsWith('.md') ? 'text/markdown' : 'application/json'};charset=utf-8` }))
  const a = g.document.createElement('a')
  a.href = url
  a.download = filename
  g.document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => g.URL.revokeObjectURL(url), 1000)
  return true
}

export async function copyText(text: string): Promise<boolean> {
  try {
    const clip = (globalThis as any).navigator?.clipboard
    if (!clip?.writeText) return false
    await clip.writeText(text)
    return true
  } catch {
    return false
  }
}

/** 파일 고르기 창을 열어 고른 파일 내용을 돌려준다. 취소하면 null. */
export function pickTextFile(): Promise<string | null> {
  const g = globalThis as any
  if (!g.document) return Promise.resolve(null)
  return new Promise((resolve) => {
    const input = g.document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json,text/plain,text/markdown,.md'
    input.onchange = async () => {
      const file = input.files?.[0]
      resolve(file ? await file.text() : null)
    }
    input.click()
  })
}

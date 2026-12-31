/** 방향 없는 간선 이름. */
export const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/** 소수 7자리(약 1cm)로 맞춘다. pathNodes.ts 의 기존 좌표 자릿수와 같다. */
export const round7 = (n: number) => Math.round(n * 1e7) / 1e7

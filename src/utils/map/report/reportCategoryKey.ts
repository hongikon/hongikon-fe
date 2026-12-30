import type { ReportCategory } from '../../../types'

/**
 * 서버는 옛 앱 때문에 공사·통제를 `category: 'ETC'` + 라벨 "공사·통제"로 내려주고, 실제 값은 `categoryKey` 에 싣는다.
 * API 에서 받자마자 되돌려 화면은 `category` 만 보면 되게 한다.
 */
export function withCategoryKey<T extends { category: ReportCategory; customCategoryLabel?: string | null }>(
  report: T & { categoryKey?: string | null },
): T {
  if (report.categoryKey !== 'CONSTRUCTION') return report
  return { ...report, category: 'CONSTRUCTION', customCategoryLabel: undefined }
}

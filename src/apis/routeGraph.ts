import { adminRequest } from '../admin/api'
import { getErrorMessage } from './client'
import type { RouteAlternative } from './routes'
import type { ServerGraph } from '../utils/pathSurveyV3/serverGraph'
import { serverErrorText } from '../utils/pathSurveyV3/serverSave'

/**
 * 경로 조사 도구 '서버' 탭(11-10): 경로망 올리기(초안·검사·비교) → 길 시험 → 운영에 적용·되돌리기, 백업 다시 불러오기.
 * 서버 hongikon-be RouteGraphController(/admin/map/route-graph). 관리자 콘솔(/admin)과 같은 로그인 토큰을 쓰고, ADMIN 계정만 된다.
 */

export type GraphVersionStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED'

export interface GraphVersionSummary {
  id: number
  status: GraphVersionStatus
  sourceName: string | null
  exportedAt: string | null
  vertexCount: number
  edgeCount: number
  createdAt: string
  activatedAt: string | null
}

export interface GraphChange {
  from: string
  to: string
  activeSeconds: number
  draftSeconds: number
  activeEstimate: boolean
  draftEstimate: boolean
}

export interface GraphReport {
  checks: {
    vertices: number
    edges: number
    detachedVertices: number
    detachedSample: string[]
    unresolvedBuildingCodes: string[]
    buildingsWithoutEntrances: string[]
  }
  comparison: {
    /** 비교한 운영 경로망: 'file'(저장소 기본) 또는 'v{id}'. */
    against: string
    pairs: number
    same: number
    faster: number
    slower: number
    becameEstimate: number
    becameReal: number
    biggest: GraphChange[]
  }
}

export interface GraphVersion extends GraphVersionSummary {
  report: GraphReport | null
}

export interface GraphVersionList {
  /** 지금 운영 길찾기가 쓰는 경로망: 'file' 또는 'v{id}'. */
  activeSource: string
  bundledExportedAt: string
  versions: GraphVersionSummary[]
}

const UPLOAD_TIMEOUT_MS = 90_000

/**
 * 화면 문구. 401, 403 은 관리자 로그인 만료나 권한 없음이라 다시 로그인하라고 알린다.
 */
export const routeGraphErrorMessage = (error: unknown, fallback: string): string => serverErrorText(error, fallback, getErrorMessage)

export function listGraphVersions(): Promise<GraphVersionList> {
  return adminRequest<GraphVersionList>('/admin/map/route-graph/versions')
}

export function getGraphVersion(id: number): Promise<GraphVersion> {
  return adminRequest<GraphVersion>(`/admin/map/route-graph/versions/${id}`)
}

/** 올리면 서버가 검사하고 운영 경로망과 건물 쌍마다 비교한다(수 초). 운영에는 아직 쓰이지 않는 초안. */
export function uploadGraphVersion(
  body: { sourceName: string; graph: ServerGraph; backup: unknown },
): Promise<GraphVersion> {
  return adminRequest<GraphVersion>('/admin/map/route-graph/versions', {
    method: 'POST',
    body,
    timeoutMs: UPLOAD_TIMEOUT_MS,
    retries: 0,
  })
}

/** 운영에 적용 — 바로 앱 길찾기가 이 경로망을 쓴다(배포 없음). 예전 버전을 다시 적용하면 되돌아간다. */
export function activateGraphVersion(id: number): Promise<GraphVersion> {
  return adminRequest<GraphVersion>(`/admin/map/route-graph/versions/${id}/activate`, { method: 'POST', retries: 0 })
}

/** 올릴 때 함께 보낸 백업 원본(조사 도구로 다시 불러오기). */
export async function fetchGraphBackup(id: number): Promise<string> {
  const value = await adminRequest<unknown>(`/admin/map/route-graph/versions/${id}/backup`, { timeoutMs: 30_000 })
  return JSON.stringify(value)
}

/** 길 시험: 이 버전 경로망과 지금 운영 경로망으로 찾은 길을 나란히. */
export function previewGraphRoutes(
  id: number,
  query: { from: number; fromFloor: number | null; to: number; toFloor: number | null },
): Promise<{ version: RouteAlternative[]; active: RouteAlternative[] }> {
  const floor = (name: string, value: number | null) => (value === null ? '' : `&${name}=${encodeURIComponent(String(value))}`)
  return adminRequest(
    `/admin/map/route-graph/versions/${id}/routes?from=${query.from}${floor('fromFloor', query.fromFloor)}&to=${query.to}${floor('toFloor', query.toFloor)}`,
    { timeoutMs: 30_000 },
  )
}

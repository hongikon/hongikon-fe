import type { Building } from '../../types'
import { pageSetupScript } from './html/pageSetup'
import { entranceDebugScript } from './html/entranceDebug'
import { stateScript } from './html/state'
import { cameraScript } from './html/camera'
import { tilesScript } from './html/tiles'
import { sharedScript } from './html/shared'
import { partnersScript } from './html/partners'
import { reportsScript } from './html/reports'
import { facilitiesScript } from './html/facilities'
import { buildingsScript } from './html/buildings'
import { routesScript } from './html/routes'
import { mapTapScript } from './html/mapTap'
import { gesturesScript } from './html/gestures'
import { messagesScript } from './html/messages'

const NAVER_MAP_CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? ''

/**
 * 지도 페이지가 쓰는 건물 필드만 고른다. HTML 에 굽는 초기 데이터와 `setBuildings` 메시지가 같은 모양을 쓴다.
 */
export function mapBuildingPayload(buildings: readonly Building[]) {
  return buildings.map((building) => ({
    name: building.name,
    lat: building.lat,
    lng: building.lng,
    // 건물별 색(`building.color`)은 넘기지 않는다. 핀을 메인 컬러 하나로
    // 통일해서, 알록달록한 제휴·편의시설 마커와 성격이 다르다는 것을 보인다.
    //
    // 외곽선. 있으면 탭 판정을 중심 반경이 아니라 이 폴리곤 안쪽인지로 한다.
    // 건물은 원이 아니라서, 중심 반경만으로는 길쭉한 건물의 끝을 놓친다.
    boundary: building.boundary ?? null,
    // 떨어져 있는 나머지 덩어리들. 이것도 같은 건물로 친다.
    extraBoundaries: building.extraBoundaries ?? null,
  }))
}

/**
 * <script> 안에 그대로 넣을 JSON. 건물 데이터가 이제 서버에서 오므로, 문자열 안의 `</script>` 가
 * 스크립트를 끊지 못하게 `<` 를 이스케이프한다(JSON 값은 그대로다).
 */
function scriptSafeJSON(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}

/**
 * WebView 에 넣을 지도 문서를 만든다.
 *
 * 건물에는 마커를 그리지 않는다. 네이버 지도 배경 타일에 이미 건물 라벨이
 * 그려져 있어, 탭 좌표에서 가장 가까운 등록 건물을 찾는 방식으로 대신한다.
 * 제휴 업체는 배경에 없으므로 직접 마커를 그린다.
 *
 * `entranceDebugMode` - 임시 출입구 좌표 검증용 오버레이. `src/screens/TempEntranceDebugScreen.tsx`
 * (웹 전용 `/temp/dots`, `/temp/path` 경로)에서만 켠다 - 일반 지도 화면(MapScreen)에는 안 보인다.
 * `'dots'` 는 지점·연결선·실내 경로를 전부 그리고, `'paths'` 는 지점 마커 없이 실내 경로
 * 선만 그려 경로 모양만 따로 눈으로 확인할 수 있게 한다. `'nodes'` 는 실외 보행
 * 경로망(`pathNodes.ts`의 PATH_WAYPOINTS/PATH_EDGES)을 실제 지도 위에 그린다 -
 * 연결된 성분은 파랑, 아직 본망에 못 붙은 성분(56-60)은 주황으로 구분한다.
 * 건물 데이터(서버)·pathNodes.ts 에 실 데이터가 반영되면 이 매개변수와
 * `src/debug/entranceCheckData.ts`, `./html/entranceDebug.ts` 를 통째로 지운다.
 *
 * 지도 스크립트 본문은 `./html/` 에 기능별로 나눠 두었다(카메라·타일·제휴·제보·편의시설·건물·경로·배경 탭·제스처·메시지).
 * 각 조각의 문자열 앞에 붙인 js 주석 표시는 VS Code 확장 es6-string-html 이 문자열 안을 JS 로 색칠하게 한다.
 */
export function buildMapHTML(
  buildings: readonly Building[],
  entranceDebugMode: 'off' | 'dots' | 'paths' | 'nodes' = 'off',
): string {
  const buildingJSON = scriptSafeJSON(mapBuildingPayload(buildings))
  // 지도 스크립트는 기능별 파일(`./html/*.ts`)로 나눠 두고 원래 순서대로 이어 붙인다. 모두 한 <script> 안의
  // 같은 전역 범위라 함수·변수는 서로 이름으로 부른다. 순서를 바꾸면 초기화 순서가 달라지니 그대로 둔다.
  const script = [
    pageSetupScript,
    entranceDebugScript(buildings, entranceDebugMode),
    stateScript(buildingJSON),
    cameraScript,
    tilesScript,
    sharedScript,
    partnersScript,
    reportsScript,
    facilitiesScript,
    buildingsScript,
    routesScript,
    mapTapScript,
    gesturesScript,
    messagesScript,
  ].join('')

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; }
    /* 길찾기 경로가 그려진 동안 칩 핀(편의시설·제휴)을 흐리게 해 경로가 묻히지 않게 한다(11-08, setRouteFocus). */
    .hk-pin { transition: opacity .2s; }
    #map.route-focus .hk-pin { opacity: .5; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script type="text/javascript" src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${NAVER_MAP_CLIENT_ID}"></script>
  <script>${script}  </script>
</body>
</html>`
}

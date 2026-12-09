/** 페이지 전역 상태: 건물 목록(HTML 에 구운 초기값), 길찾기 경로 선, 제휴 선택, 시트 열림, 마커 클릭 직후 표시. */
export function stateScript(buildingJSON: string): string {
  return /* js */ `
    var buildings = ${buildingJSON};
    var routePolylines = [];
    var fromOverlay = null;
    var toOverlay = null;

    var partnerMarkers = [];
    var currentPartners = [];
    var selectedPartnerId = null;
    // 앱에서 제휴·편의시설·제보 시트가 열려 있는지(앱이 'sheetOpen' 으로 알려 준다). 건물 탭을 '시트 닫기'로만 쓸지 정한다.
    var otherSheetOpen = false;
    // 마커 클릭이 지도 클릭으로도 전달되는 경우가 있어, 직후의 배경 클릭을 무시한다.
    var lastMarkerClickAt = 0;
`
}

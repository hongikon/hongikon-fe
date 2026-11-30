import { BUILDING_PIN_WIDTH_PX, BUILDING_PIN_WIDTH_SELECTED_PX } from '../../../constants/map'
import { COLORS } from '../../../constants/colors'

/** 건물 핀: 전체 켜기·선택한 건물 하나만 보이기, 다시 그리기(`renderBuildings`). */
export const buildingsScript = /* js */ `
    // ── 건물 표시 ───────────────────────────────────────────
    // 평소에는 그리지 않는다. 27개를 늘 띄워 두면 캠퍼스가 핀으로 덮여
    // 제휴 마커가 묻히기 때문에, 사용자가 건물 버튼을 눌렀을 때만 켠다.
    // 모양은 물방울 핀이다. 제휴(둥근 사각 배지)와 한눈에 구분되어야 한다.
    // 핀만 찍고 이름은 붙이지 않는다. 27개를 한꺼번에 켜면 캠퍼스 중앙부에서
    // 이름끼리, 또 네이버 기본 라벨과도 겹쳐 어느 것도 읽히지 않았다.
    // 건물 이름은 핀을 눌렀을 때 뜨는 배너에서 확인한다.
    var BUILDING_COLOR = '${COLORS.primary}';

    function buildingPinHTML(selected) {
      var w = selected ? ${BUILDING_PIN_WIDTH_SELECTED_PX} : ${BUILDING_PIN_WIDTH_PX};
      var h = Math.round(w * 1.32);

      // viewBox 24x32 물방울. 뾰족한 끝이 아래(y=32)라 좌표에 정확히 얹을 수 있다.
      var pin = '<svg viewBox="0 0 24 32" width="' + w + '" height="' + h + '" style="display:block;pointer-events:auto;'
        + 'filter:drop-shadow(0 1px 3px rgba(0,0,0,0.32));">'
        + '<path d="M12 1.2c-6 0-10.8 4.8-10.8 10.8 0 7.9 10.8 18.8 10.8 18.8S22.8 19.9 22.8 12C22.8 6 18 1.2 12 1.2z" '
        + 'fill="' + BUILDING_COLOR + '" stroke="#fff" stroke-width="2"/>'
        + '<circle cx="12" cy="11.8" r="4" fill="#fff"/></svg>';

      return '<div style="display:flex;justify-content:center;width:100%;pointer-events:none;">'
        + pin + '</div>';
    }

    function removeBuildingOverlays() {
      buildingMarkers.forEach(function(marker) { marker.setMap(null); });
      buildingMarkers = [];
    }

    /**
     * 그릴 건물 목록.
     * 버튼을 켰으면 27개 전부, 껐으면 탭한 건물 하나만. 아무것도 안 골랐으면 없음.
     */
    function buildingsToDraw() {
      if (buildingsAllOn) return buildings;
      if (selectedBuildingName === null) return [];
      return buildings.filter(function(b) { return b.name === selectedBuildingName; });
    }

    function renderBuildings() {
      removeBuildingOverlays();
      var boxW = 140;
      var padTop = 2;

      buildingsToDraw().forEach(function(building) {
        var selected = building.name === selectedBuildingName;

        // 건물은 핀 하나로만 표시한다. 외곽선(building.boundary)은 화면에
        // 그리지 않고 탭 판정에만 쓴다 — 건물 모양을 칠하면 지도가 무거워
        // 보이고, 배경 지도의 건물 윤곽과 겹쳐 오히려 읽기 어려웠다.
        var w = selected ? ${BUILDING_PIN_WIDTH_SELECTED_PX} : ${BUILDING_PIN_WIDTH_PX};
        var h = Math.round(w * 1.32);
        var boxH = padTop + h;

        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(building.lat, building.lng),
          map: map,
          // 제휴 마커(100·200)보다 아래에 둔다. 건물은 배경, 제휴가 주인공이다.
          zIndex: selected ? 60 : 50,
          icon: {
            content: '<div style="width:' + boxW + 'px;padding-top:' + padTop + 'px;pointer-events:none;">'
              + buildingPinHTML(selected) + '</div>',
            size: new naver.maps.Size(boxW, boxH),
            // 핀의 뾰족한 끝이 건물 좌표에 오도록 잡는다.
            anchor: new naver.maps.Point(boxW / 2, padTop + h),
          },
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          if (pickerActive || window.__surveyMode) return;
          lastMarkerClickAt = new Date().getTime();
          selectedBuildingName = building.name;
          renderBuildings();
          focusOn(building.lat, building.lng);
          post({ type: 'buildingTap', name: building.name });
        });
        tapOnlyBadge(marker);
        buildingMarkers.push(marker);
      });
    }
`

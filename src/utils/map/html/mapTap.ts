import { MARKER_CLICK_GUARD_MS } from '../../../constants/map'

/** 지도 배경 탭: 탭한 자리의 건물 찾기(외곽선 안쪽 판정·가까운 건물)와 클릭 처리. */
export const mapTapScript = /* js */ `
    // ── 지도 배경 탭 ────────────────────────────────────────
    // 네이버 지도 SDK는 배경 타일에 그려진 건물 라벨의 클릭을 알려주지 않는다.
    // 대신 탭 좌표에서 가장 가까운 등록 건물을 찾아 라벨을 누른 것처럼 처리한다.
    /**
     * 점이 폴리곤 안에 있는지(ray casting).
     * 건물 외곽선은 볼록하지 않은 ㄱ·ㄷ자 모양이 흔해서, 꼭짓점까지의 거리로는
     * 판정할 수 없다. 좌표는 [lat, lng] 순서다.
     */
    function isInsidePolygon(lat, lng, polygon) {
      var inside = false;
      for (var i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        var yi = polygon[i][0], xi = polygon[i][1];
        var yj = polygon[j][0], xj = polygon[j][1];
        var intersects = ((yi > lat) !== (yj > lat))
          && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);
        if (intersects) inside = !inside;
      }
      return inside;
    }

    // 건물이 떨어진 여러 덩어리로 되어 있으면 그중 아무 곳이나 안쪽이면 잡는다.
    function isInsideBuilding(lat, lng, b) {
      if (b.boundary && b.boundary.length > 2 && isInsidePolygon(lat, lng, b.boundary)) return true;
      if (!b.extraBoundaries) return false;
      for (var k = 0; k < b.extraBoundaries.length; k++) {
        var ring = b.extraBoundaries[k];
        if (ring && ring.length > 2 && isInsidePolygon(lat, lng, ring)) return true;
      }
      return false;
    }

    /**
     * 탭 좌표가 실제로 들어있는 건물. 27개 전부 외곽선이 있으므로 그 안쪽인
     * 경우에만 잡는다 — 근처를 눌렀다고 반경으로 스냅하지 않는다.
     */
    function buildingAt(lat, lng) {
      for (var i = 0; i < buildings.length; i++) {
        if (isInsideBuilding(lat, lng, buildings[i])) return buildings[i];
      }
      return null;
    }

    /**
     * 핀 근처 건물(제보 롱프레스·위치 고르기). 건물 밖에서 벌어지는 일이 많아 좌표는 스냅하지 않고,
     * 화면에는 좌표 대신 건물명을 보여 주려고 가장 가까운 건물을 후보로 올려보낸다.
     * 다만 maxMeters 보다 멀면 null 이다 — 캠퍼스 밖 가게에 "○○관 근처"가 붙거나, 한참 떨어진
     * 곳의 제보가 엉뚱한 건물로 올라가지 않게 한다.
     */
    function nearestBuilding(lat, lng, maxMeters) {
      for (var i = 0; i < buildings.length; i++) {
        if (isInsideBuilding(lat, lng, buildings[i])) return buildings[i];
      }

      var nearest = null;
      var nearestDistance = Infinity;
      buildings.forEach(function(b) {
        var d = distanceMeters(lat, lng, b.lat, b.lng);
        if (d < nearestDistance) {
          nearestDistance = d;
          nearest = b;
        }
      });
      return nearestDistance <= maxMeters ? nearest : null;
    }

    naver.maps.Event.addListener(map, 'click', function(e) {
      if (pickerActive || window.__surveyMode) return;
      // 관성 스크롤이 남아 있는 채로 탭해도 배너가 바로 돌아오게 한다.
      post({ type: 'mapDragEnd' });
      map.setOptions({ scaleControl: true });
      if (!e || !e.coord) return;
      if (new Date().getTime() - lastMarkerClickAt < ${MARKER_CLICK_GUARD_MS}) return;
      // 길게 눌러 제보 작성이 열린 직후의 click 은 그 손동작의 꼬리다.
      // 막지 않으면 작성창 뒤에서 건물 배너까지 함께 열린다.
      if (new Date().getTime() - lastLongPressAt < ${MARKER_CLICK_GUARD_MS}) return;

      // 제휴·편의시설·제보 시트가 열린 채 누른 탭은 앱에서 '시트 닫기'로만 쓴다. 그런데 페이지가 먼저 건물로 날아가
      // 19배 확대하고 핀을 띄워, 시트만 닫히고 보던 화면을 잃었다(10-07 점검). 이때는 건물 선택·이동을 하지 않는다.
      // 시트를 남긴 채 위치를 고르는 중(제보 수정의 장소 추가)엔 탭으로 시트를 닫지 않는다 — 고치던 내용이 사라진다.
      if (pickerActive && otherSheetOpen) return;

      var dismissOnly = otherSheetOpen || selectedPartnerId !== null;
      if (selectedPartnerId !== null) {
        overlapCycle.key = null;
        changeSelectedPartner(null);
        post({ type: 'partnerDismiss' });
      }

      var lat = e.coord.lat();
      var lng = e.coord.lng();
      var hit = buildingAt(lat, lng);

      if (dismissOnly && hit) {
        otherSheetOpen = false;
        post({ type: 'sheetDismiss' });
        return;
      }

      // 건물 외곽선 안쪽을 탭했을 때만 핀이 뜬다. 빈 곳을 탭했으면 거둔다.
      var nextName = hit ? hit.name : null;
      if (nextName !== selectedBuildingName) {
        selectedBuildingName = nextName;
        renderBuildings();
      }

      if (hit) {
        focusOn(hit.lat, hit.lng);
        post({ type: 'buildingTap', name: hit.name });
      } else if (nextName === null && selectedBuildingName === null) {
        // 빈 곳을 눌렀으면 핀뿐 아니라 건물 배너도 닫는다.
        // 핀만 사라지고 배너가 남으면, 지도에 없는 건물 정보가 떠 있게 된다.
        post({ type: 'buildingDismiss' });
      }
    });
`

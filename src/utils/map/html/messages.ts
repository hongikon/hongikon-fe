import { CAMPUS_CENTER, DEFAULT_ZOOM } from '../../../constants/map'
import { COLORS } from '../../../constants/colors'

/** 앱 → 지도 메시지 처리(`handleNativeMessage`). 앱과 웹 모두 injectJavaScript 로 직접 부른다. */
export const messagesScript = /* js */ `
    function handleNativeMessage(data) {
      try {
        var msg = JSON.parse(data);

        if (msg.type === 'setPartners') {
          currentPartners = msg.partners || [];
          selectedPartnerId = null;
          overlapCycle.key = null;
          renderPartners();
          fitToBounds(msg.bounds, true);
        }

        if (msg.type === 'clearPartners') {
          currentPartners = [];
          selectedPartnerId = null;
          overlapCycle.key = null;
          removePartnerOverlays();
          // 마커만 거둔다. 예전엔 여기서 카메라를 캠퍼스 중심으로 되돌려, 갈래 칩만 눌러도 보던 자리를 잃었다.
          // 캠퍼스로 돌아가기는 학사모 버튼이 한다.
        }

        if (msg.type === 'setReports') {
          renderReports(msg.markers || []);
        }

        if (msg.type === 'clearReports') {
          removeReportOverlays();
        }

        if (msg.type === 'setFacilities') {
          renderFacilities(msg.markers || []);
          fitToBounds(msg.bounds, true);
        }

        if (msg.type === 'clearFacilities') {
          removeFacilityOverlays();
        }

        // 지도 데이터(서버)가 바뀌면 건물 목록을 통째로 바꾼다. HTML 에 구운 초기 건물은 이 메시지를 모르는
        // 예전 앱이 계속 쓰므로 남겨 둔다. 핀·탭 판정(외곽선)·근처 건물 찾기가 모두 이 목록을 다시 읽는다.
        if (msg.type === 'setBuildings') {
          var next = [];
          (msg.buildings || []).forEach(function(b) {
            if (!b || typeof b.name !== 'string' || typeof b.lat !== 'number' || typeof b.lng !== 'number') return;
            next.push({
              name: b.name,
              lat: b.lat,
              lng: b.lng,
              boundary: Array.isArray(b.boundary) ? b.boundary : null,
              extraBoundaries: Array.isArray(b.extraBoundaries) ? b.extraBoundaries : null,
            });
          });
          buildings = next;
          var stillThere = buildings.some(function(b) { return b.name === selectedBuildingName; });
          if (!stillThere) selectedBuildingName = null;
          renderBuildings();
        }

        if (msg.type === 'showBuildings') {
          buildingsAllOn = true;
          selectedBuildingName = msg.name === undefined ? null : msg.name;
          renderBuildings();
        }

        // 버튼을 꺼도 탭해서 고른 건물 하나는 남긴다. 배너가 떠 있는데
        // 핀만 사라지면 무엇을 보고 있는지 알 수 없다.
        if (msg.type === 'hideBuildings') {
          buildingsAllOn = false;
          renderBuildings();
        }

        // 배너를 닫는 등, 네이티브 쪽에서 건물 선택만 풀 때 쓴다.
        // 핀을 끄지는 않으므로 renderBuildings 로 강조만 되돌린다.
        // 11-11: 핀이 하나도 없을 때(건물 핀 꺼짐·아무것도 안 고름)도 다시 그린다 — 물어보기 '지도에서 보기'로 건물을 고르면
        // 그 건물 핀이 떠야 하는데, 그려진 핀이 있을 때만 다시 그려 핀 없이 카메라만 옮겨졌다.
        if (msg.type === 'selectBuilding') {
          selectedBuildingName = msg.name === undefined ? null : msg.name;
          if (buildings.length > 0) renderBuildings();
        }

        if (msg.type === 'selectPartner') {
          overlapCycle.key = null;
          changeSelectedPartner(msg.id === undefined ? null : msg.id);
        }

        // 검색 결과를 고른 경우. 한 업체를 화면 가운데로 가져온다.
        // setPartners 의 bounds 는 캠퍼스를 항상 포함해 한 곳으로 좁혀지지 않는다.
        if (msg.type === 'focusPartner') {
          overlapCycle.key = null;
          changeSelectedPartner(msg.id);
          var focused = currentPartners.filter(function(p) { return p.id === msg.id; })[0];
          if (focused) {
            focusOn(focused.lat, focused.lng, msg.zoom);
          }
        }

        // 제보 알림을 탭해 들어온 경우. 그 제보 자리를 화면 가운데로 가져온다(마커는 setReports 가 그린다).
        // 관리자 "지도에서 보기": 승인 전 제보도 볼 수 있게 그 좌표에 임시 핀 하나를 찍는다(다음 미리보기나 다시 불러오면 사라짐).
        if (msg.type === 'previewPin') {
          if (window.__previewPin) window.__previewPin.setMap(null);
          // 네이버 기본 파란 핀 대신 앱 색(남색) 점 + 위에 말풍선 이름표. 지우기는 앱이 window.__previewPin 을 직접 거둔다.
          var previewLabel = String(msg.label || '제보 위치').replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
          });
          var previewW = 200;
          window.__previewPin = new naver.maps.Marker({
            position: new naver.maps.LatLng(msg.lat, msg.lng),
            map: map,
            zIndex: 1000,
            clickable: false,
            icon: {
              content: '<div style="width:' + previewW + 'px;display:flex;flex-direction:column;align-items:center;pointer-events:none;">'
                + '<div style="max-width:' + previewW + 'px;padding:4px 8px;border-radius:8px;background:#05014A;color:#fff;'
                + 'font:600 12px/16px -apple-system,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
                + 'box-shadow:0 1px 4px rgba(0,0,0,.25);">검토 중 · ' + previewLabel + '</div>'
                + '<div style="width:2px;height:8px;background:#05014A;"></div>'
                + '<div style="width:14px;height:14px;border-radius:7px;background:#05014A;border:3px solid #fff;box-shadow:0 0 0 1px #05014A;"></div>'
                + '</div>',
              size: new naver.maps.Size(previewW, 50),
              anchor: new naver.maps.Point(previewW / 2, 43),
            },
          });
        }

        if (msg.type === 'focusReport') {
          focusOn(msg.lat, msg.lng, msg.zoom);
        }

        if (msg.type === 'selectReportPin') {
          selectReportPin({ id: msg.id, pin: msg.pin });
        }

        // 제보 시트가 닫히거나 다른 제보로 바뀌면 고른 핀을 푼다.
        if (msg.type === 'reportSelection' && selectedReportPin && selectedReportPin.id !== msg.id) {
          selectReportPin(null);
        }

        if (msg.type === 'showRoute') {
          clearRouteOverlays();
          var routes = msg.routes || [];
          var selected = msg.selectedIndex || 0;

          routes.forEach(function(route, i) {
            var path = route.points.map(function(p) { return new naver.maps.LatLng(p.lat, p.lng); });
            routePolylines.push(new naver.maps.Polyline({
              map: map,
              path: path,
              // 다른 경로는 회색 실선(11-09). 누르는 자리는 앱이 routeStyleScript 로 겹친다.
              strokeWeight: 5,
              strokeColor: i === selected ? '${COLORS.primary}' : '#A3A7B3',
              strokeOpacity: 0.9,
              strokeStyle: 'solid',
              zIndex: i === selected ? 200 : 100,
            }));
          });

          if (routes.length > 0) {
            var firstRoute = routes[0].points;
            var from = firstRoute[0];
            var to = firstRoute[firstRoute.length - 1];
            fromOverlay = new naver.maps.Marker({
              position: new naver.maps.LatLng(from.lat, from.lng),
              icon: {
                content: makeRouteMarkerHTML('#05014A', '출발'),
                size: new naver.maps.Size(32, 32),
                anchor: new naver.maps.Point(16, 16),
              },
              map: map,
            });
            toOverlay = new naver.maps.Marker({
              position: new naver.maps.LatLng(to.lat, to.lng),
              icon: {
                content: makeRouteMarkerHTML('#05014A', '도착'),
                size: new naver.maps.Size(32, 32),
                anchor: new naver.maps.Point(16, 16),
              },
              map: map,
            });
          }

          drawRestrictions(msg.restrictions);
          fitToBounds(boundsFromRoutes(routes));
        }

        if (msg.type === 'selectRouteAlternative') {
          routePolylines.forEach(function(poly, i) {
            var isSelected = i === msg.index;
            poly.setOptions({
              strokeWeight: 5,
              strokeColor: isSelected ? '${COLORS.primary}' : '#A3A7B3',
              strokeOpacity: 0.9,
              strokeStyle: 'solid',
              zIndex: isSelected ? 200 : 100,
            });
          });
        }

        if (msg.type === 'setRouteFocus') {
          container.classList.toggle('route-focus', !!msg.on);
        }

        if (msg.type === 'sheetOpen') {
          otherSheetOpen = !!msg.open;
        }

        if (msg.type === 'clearRoute') {
          cancelFocus();
          clearRouteOverlays();
          map.setZoom(${DEFAULT_ZOOM});
          map.panTo(new naver.maps.LatLng(${CAMPUS_CENTER.lat}, ${CAMPUS_CENTER.lng}), { duration: 420, easing: 'easeOutCubic' });
        }

        if (msg.type === 'movePicker') {
          cancelFocus();
          map.setCenter(new naver.maps.LatLng(msg.lat, msg.lng));
        }

        if (msg.type === 'setEditorPins') {
          editorPinMarkers.forEach(function(marker) { marker.setMap(null); });
          editorPinMarkers = (msg.pins || []).map(function(pin) {
            var marker = new naver.maps.Marker({
              position: new naver.maps.LatLng(pin.lat, pin.lng),
              map: map,
              zIndex: 400,
              icon: {
                content: '<div style="width:28px;height:28px;border-radius:50%;box-sizing:border-box;background:#fff;'
                  + 'border:2px solid ' + REPORT_PIN_COLOR + ';color:' + REPORT_PIN_COLOR + ';font:700 14px sans-serif;'
                  + 'display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.25);">'
                  + Number(pin.n) + '</div>',
                anchor: new naver.maps.Point(14, 14),
              },
            });
            naver.maps.Event.addListener(marker, 'click', function() {
              lastMarkerClickAt = new Date().getTime();
              post({ type: 'editorPinTap', index: Number(pin.n) - 1 });
            });
            return marker;
          });
        }

        if (msg.type === 'startLocationPicker') {
          cancelLongPress();
          pickerActive = true;
          pickerPurpose = msg.purpose === 'partner' ? 'partner' : 'report';
          postPickerCenter();
        }

        if (msg.type === 'stopLocationPicker') {
          pickerActive = false;
        }
      } catch(e) {}
    }

    // window/document 의 'message' 리스너는 두지 않는다. 앱(MapScreen.postToMap)과 웹(NaverMapView.web.tsx)은
    // 모두 injectJavaScript 로 handleNativeMessage(...) 를 직접 부른다. 리스너가 있으면 hongikon.com 을 연
    // 다른 사이트(window.open·iframe)가 postMessage 로 지도에 임의 마커 HTML 을 넣어 이 출처에서 스크립트를
    // 실행할 수 있었다(웹 로그인 토큰 탈취 가능 — 2026-10 보안 점검).
`

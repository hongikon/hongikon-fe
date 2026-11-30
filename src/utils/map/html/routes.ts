/** 화면 맞추기(`fitToBounds`)와 길찾기 경로: 경로 범위, 관리자가 막은 곳 표시(`drawRestrictions`), 경로 지우기. */
export const routesScript = /* js */ `
    // 지도 칸이 이만큼 넓으면(데스크톱 웹) 칩 결과를 맞춘 뒤 한 단계 더 확대한다 — 넓은 화면은 같은 범위가 멀리서 보여
    // 축척이 300m 로 잡혔다(10-08 요청: 데스크톱은 100m 근처, 모바일은 지금 그대로).
    var WIDE_MAP_WIDTH = 700;

    function fitToBounds(bounds, zoomInWhenWide) {
      if (!bounds) return;
      // 진행 중인 '눌러 보기' 확대가 늦게 끝나며 이 맞춤을 옛 핀 19배로 덮지 않게 먼저 멈춘다.
      cancelFocus();
      map.fitBounds(new naver.maps.LatLngBounds(
        new naver.maps.LatLng(bounds.swLat, bounds.swLng),
        new naver.maps.LatLng(bounds.neLat, bounds.neLng)
      ));
      if (zoomInWhenWide && container.clientWidth >= WIDE_MAP_WIDTH) {
        map.setZoom(map.getZoom() + 1);
      }
    }

    // 대안 경로 전부가 화면에 들어오도록, 모든 경로의 모든 점을 합쳐 범위를 잡는다.
    function boundsFromRoutes(routes) {
      var swLat = Infinity, swLng = Infinity, neLat = -Infinity, neLng = -Infinity;
      var found = false;
      routes.forEach(function(route) {
        route.points.forEach(function(p) {
          found = true;
          swLat = Math.min(swLat, p.lat);
          swLng = Math.min(swLng, p.lng);
          neLat = Math.max(neLat, p.lat);
          neLng = Math.max(neLng, p.lng);
        });
      });
      if (!found) return null;
      return { swLat: swLat, swLng: swLng, neLat: neLat, neLng: neLng };
    }

    // 관리자가 막은 곳(11-22): 빨간 점선 구간 + 가운데 금지 표시. 길찾기 경로와 함께 그리고 함께 지운다.
    var restrictionOverlays = [];

    function drawRestrictions(spots) {
      (spots || []).forEach(function(spot) {
        var pts = (spot.points || []).map(function(p) { return new naver.maps.LatLng(p[0], p[1]); });
        if (pts.length === 0) return;
        if (pts.length > 1) {
          restrictionOverlays.push(new naver.maps.Polyline({
            map: map, path: pts, strokeWeight: 5, strokeColor: '#DC2626', strokeOpacity: 0.9,
            strokeStyle: 'shortdash', zIndex: 250,
          }));
        }
        var mid = pts.length > 1
          ? new naver.maps.LatLng((pts[0].lat() + pts[1].lat()) / 2, (pts[0].lng() + pts[1].lng()) / 2)
          : pts[0];
        restrictionOverlays.push(new naver.maps.Marker({
          map: map, position: mid, zIndex: 260,
          title: spot.label ? spot.label + ' 통행 불가' : '통행 불가',
          icon: { content: banBadgeHTML(22), size: new naver.maps.Size(22, 22), anchor: new naver.maps.Point(11, 11) },
        }));
      });
    }

    function clearRouteOverlays() {
      restrictionOverlays.forEach(function(o) { o.setMap(null); });
      restrictionOverlays = [];
      routePolylines.forEach(function(p) { p.setMap(null); });
      routePolylines = [];
      if (fromOverlay) { fromOverlay.setMap(null); fromOverlay = null; }
      if (toOverlay) { toOverlay.setMap(null); toOverlay = null; }
    }
`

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

    // 휠·손가락 확대 동안 길찾기 선 잔상(11-30 요청). 네이버는 직접 확대하는 동안(약 0.3초) 선·마커 층을 통째로
    // display:none 으로 감추고 타일 층만 키운다 — 그래서 선이 끊겼다가 새 배율로 다시 나타났다.
    // 선 층이 감춰지면 경로 선(SVG)을 복사해 타일 층 안에 넣어 타일과 같이 커지게 하고, 굵기는 매 프레임 지금 배율로 나눠
    // 화면에서 같은 굵기로 보이게 한다. 네이버가 선 층을 다시 보이면(새 배율로 다시 그림) 복사본을 지운다.
    // 복사본 자리: 감춰진 뒤에는 잴 수 없어, 지도가 멈출 때마다(idle) 타일 층 기준 선 층 SVG 의 자리를 적어 둔다.
    (function keepRouteLinesDuringZoom() {
      var panes = map.getPanes ? map.getPanes() : null;
      var lineLayer = panes && panes.overlayLayer;
      if (!lineLayer || typeof MutationObserver !== 'function') return;
      var Matrix = window.DOMMatrix || window.WebKitCSSMatrix;
      var saved = null; // { host, svg, left, top }
      var ghost = null;
      var ghostPaths = [];

      function routeShown() { return routePolylines.length > 0 || restrictionOverlays.length > 0; }
      function scaleOf(el) {
        var s = 1;
        var root = map.getElement();
        while (el && el !== root) {
          try {
            var t = getComputedStyle(el).transform;
            if (t && t !== 'none' && Matrix) { var m = new Matrix(t); s *= Math.sqrt(m.a * m.a + m.b * m.b) || 1; }
          } catch (e) {}
          el = el.parentElement;
        }
        return s;
      }
      function remember() {
        saved = null;
        if (!routeShown() || getComputedStyle(lineLayer).display === 'none') return;
        var svg = lineLayer.querySelector('svg');
        var host = tileLayer();
        if (!svg || !host || host.contains(lineLayer)) return;
        // 지도가 멈춘 뒤라 두 층 모두 배율이 1 이다. 화면상 차이가 곧 타일 층 안에서의 자리다.
        if (scaleOf(host) !== 1) return;
        var sr = svg.getBoundingClientRect();
        var hr = host.getBoundingClientRect();
        saved = { host: host, svg: svg, left: sr.left - hr.left, top: sr.top - hr.top };
      }
      function fit() {
        if (!ghost) return;
        var s = scaleOf(ghost.parentElement);
        ghostPaths.forEach(function(p) { p.el.style.strokeWidth = (p.width / s) + 'px'; });
        requestAnimationFrame(fit);
      }
      function showGhost() {
        if (ghost || !saved || !routeShown() || !saved.host.isConnected) return;
        var copy = saved.svg.cloneNode(true);
        copy.setAttribute('data-route-ghost', '1');
        copy.style.position = 'absolute';
        copy.style.margin = '0';
        copy.style.left = saved.left + 'px';
        copy.style.top = saved.top + 'px';
        copy.style.pointerEvents = 'none';
        copy.style.zIndex = '1000';
        var origPaths = saved.svg.querySelectorAll('path, polyline, line');
        ghostPaths = [];
        Array.prototype.forEach.call(copy.querySelectorAll('path, polyline, line'), function(el, i) {
          var w = parseFloat(el.getAttribute('stroke-width')) || parseFloat(el.style.strokeWidth)
            || (origPaths[i] ? parseFloat(getComputedStyle(origPaths[i]).strokeWidth) : 0) || 0;
          if (w > 0) ghostPaths.push({ el: el, width: w });
        });
        saved.host.appendChild(copy);
        ghost = copy;
        requestAnimationFrame(fit);
      }
      function hideGhost() {
        if (!ghost) return;
        if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
        ghost = null;
        ghostPaths = [];
      }
      new MutationObserver(function() {
        if (getComputedStyle(lineLayer).display === 'none') showGhost();
        else hideGhost();
      }).observe(lineLayer, { attributes: true, attributeFilter: ['style'] });
      naver.maps.Event.addListener(map, 'idle', function() { if (!ghost) remember(); });
      // 경로를 지우면 복사본·자리도 버린다. 새로 그린 경로는 그 뒤 화면 맞춤이 끝나는 idle 에서 다시 잰다.
      var clearRouteOverlaysBase = clearRouteOverlays;
      clearRouteOverlays = function() { hideGhost(); saved = null; clearRouteOverlaysBase(); };
    })();
`

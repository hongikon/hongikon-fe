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

    // 휠·손가락 확대 동안 길찾기 선 잔상(11-30 요청). 네이버는 직접 확대하는 동안 선·마커 층을 display:none 으로 감추고
    // 타일 층만 CSS zoom 으로 키운다(매 프레임 값이 바뀐다) — 그래서 선이 끊겼다가 새 배율로 다시 나타났다.
    // 경로가 있으면 선 층만은 계속 보이게 두고(스타일시트 !important 가 네이버의 인라인 display:none 을 이긴다),
    // 매 프레임 타일 층과 같은 zoom 을 선 층에 준다. 두 층은 같은 자리(0,0)에서 시작해 선이 타일과 똑같이 커진다.
    // 선 굵기는 그 zoom 으로 나눠 화면에서 같은 굵기로 둔다. 네이버가 선 층을 다시 보이면(새 배율로 다시 그림) 모두 되돌린다.
    // 여러 단계를 이어 확대해도 저장해 둔 자리 없이 매 프레임 지금 값만 쓴다.
    (function keepRouteLinesDuringZoom() {
      var panes = map.getPanes ? map.getPanes() : null;
      var lineLayer = panes && panes.overlayLayer;
      var markerLayer = panes && panes.overlayImage;
      if (!lineLayer || typeof MutationObserver !== 'function') return;
      var css = document.createElement('style');
      // 마커 층은 길과 상관없는 마커(제휴 가게·제보 핀)까지 담고 있어, 층은 보이게 하되 안의 마커는 모두 숨기고
      // 길 위의 표시(출발·도착·계단 등)만 개별로 다시 보이게 한다.
      css.textContent = '.hk-route-zooming { display: block !important; } .hk-route-zooming-img { display: block !important; } .hk-route-zooming-img > * { visibility: hidden; }';
      document.head.appendChild(css);
      var active = false;
      var paths = []; // { el, inline }

      function routeShown() { return routePolylines.length > 0 || restrictionOverlays.length > 0; }
      // 네이버가 확대하는 동안 타일을 담은 상자에 매 프레임 zoom·left·top 을 쓴다(화면 위치 = zoom × (left + x)).
      // 그 상자를 찾아 같은 세 값을 선 층에 준다. 선 층 상자도 같은 자리(0,0)에서 시작해 선이 타일과 똑같이 움직인다.
      function tileHost() {
        var root = map.getElement();
        var imgs = root.querySelectorAll('img');
        for (var i = 0; i < imgs.length; i++) {
          if (imgs[i].width < 128 || imgs[i].height < 128) continue;
          var el = imgs[i].parentElement;
          while (el && el !== root) {
            var z = parseFloat(el.style.zoom);
            if (z > 0 && z !== 1) return el;
            el = el.parentElement;
          }
        }
        // 앱 안 지도(WebView)는 zoom 대신 타일 상자에 transform: matrix(배율…) 과 transform-origin(손가락 중심)을 쓴다.
        var all = root.querySelectorAll('div');
        for (var j = 0; j < all.length; j++) {
          var t = all[j].style.transform;
          if (!t || t.indexOf('matrix(') !== 0) continue;
          var sc = parseFloat(t.slice(7));
          if (!(sc > 0) || Math.abs(sc - 1) < 0.0001) continue;
          if (panes && Object.keys(panes).some(function(k) { return panes[k].contains(all[j]); })) continue;
          return all[j];
        }
        return null;
      }
      function hostScale(el) {
        var z = parseFloat(el.style.zoom);
        if (z > 0) return z;
        var t = el.style.transform || '';
        return t.indexOf('matrix(') === 0 ? parseFloat(t.slice(7)) || 1 : 1;
      }
      var saved = null; // 선 층의 원래 left·top·zoom
      var savedImg = null; // 마커 층의 원래 left·top·zoom
      var marks = []; // 길 위 표시: { el, ax, ay, prev }
      // 길 위에 올린 표시(출발·도착, 건물 안 계단·엘리베이터 등, 막힌 곳 배지, 출발 대기 핀)의 DOM.
      function routeMarkElements() {
        var all = [fromOverlay, toOverlay, window.__hkPendingStart].concat(window.__hkRouteMarkers || [], restrictionOverlays);
        var out = [];
        all.forEach(function(m) {
          if (!m || typeof m.getElement !== 'function' || typeof m.getIcon !== 'function') return;
          var el = m.getElement();
          if (!el || !el.style) return;
          var icon = m.getIcon() || {};
          var a = icon.anchor || { x: 0, y: 0 };
          out.push({ el: el, ax: a.x || 0, ay: a.y || 0 });
        });
        return out;
      }
      var hostEl = null; // 지금 타일 상자(자리를 한 번 찾으면 계속 쓴다)
      // 타일 상자의 zoom·left·top 을 선 층에 그대로 옮긴다.
      function apply() {
        var z = hostEl ? hostScale(hostEl) : 1;
        var viaTransform = !!(hostEl && !(parseFloat(hostEl.style.zoom) > 0));
        if (viaTransform) {
          lineLayer.style.transform = hostEl.style.transform;
          lineLayer.style.transformOrigin = hostEl.style.transformOrigin;
        } else {
          lineLayer.style.zoom = String(z);
          lineLayer.style.left = (hostEl ? parseFloat(hostEl.style.left) || 0 : 0) + 'px';
          lineLayer.style.top = (hostEl ? parseFloat(hostEl.style.top) || 0 : 0) + 'px';
        }
        paths.forEach(function(p) {
          var w = parseFloat(p.inline) || parseFloat(p.el.getAttribute('stroke-width')) || 0;
          if (w > 0) p.el.style.strokeWidth = (w / z) + 'px';
        });
        if (markerLayer) {
          if (viaTransform) {
            markerLayer.style.transform = lineLayer.style.transform;
            markerLayer.style.transformOrigin = lineLayer.style.transformOrigin;
          } else {
            markerLayer.style.zoom = lineLayer.style.zoom;
            markerLayer.style.left = lineLayer.style.left;
            markerLayer.style.top = lineLayer.style.top;
          }
          // 층이 z 배로 커지니 표시는 앵커 점을 기준으로 1/z 로 줄여 화면에서 같은 크기·같은 자리로 둔다.
          marks.forEach(function(m) { m.el.style.transform = 'scale(' + (1 / z) + ')'; });
        }
      }
      // 매 프레임 시작에 값을 읽어 옮기면 그 프레임 안에서 네이버가 값을 바꾼 뒤라 선이 한 프레임 늦게 따라간다
      // (웹에서 확대하는 동안 선이 지도와 어긋났다가, 끝나며 한 번에 튀었다 — 12-15). 타일 상자의 style 이 바뀌는 즉시
      // (같은 프레임, 그리기 전에) 옮기도록 MutationObserver 로 지켜본다.
      var hostObserver = new MutationObserver(function() { if (active) apply(); });
      function watch(el) {
        hostObserver.disconnect();
        hostEl = el;
        if (el) hostObserver.observe(el, { attributes: true, attributeFilter: ['style'] });
      }
      // 상자가 다시 만들어졌거나 아직 못 찾았을 때를 위해 프레임마다 확인도 한다.
      function frame() {
        if (!active) return;
        if (!hostEl || !hostEl.isConnected) watch(tileHost());
        apply();
        requestAnimationFrame(frame);
      }
      function start() {
        if (active || !routeShown()) return;
        active = true;
        watch(null);
        saved = { left: lineLayer.style.left, top: lineLayer.style.top, zoom: lineLayer.style.zoom, transform: lineLayer.style.transform, origin: lineLayer.style.transformOrigin };
        paths = Array.prototype.map.call(lineLayer.querySelectorAll('path, polyline, line'), function(el) {
          return { el: el, inline: el.style.strokeWidth };
        });
        lineLayer.classList.add('hk-route-zooming');
        if (markerLayer) {
          savedImg = { left: markerLayer.style.left, top: markerLayer.style.top, zoom: markerLayer.style.zoom, transform: markerLayer.style.transform, origin: markerLayer.style.transformOrigin };
          marks = routeMarkElements().map(function(m) {
            m.prev = { visibility: m.el.style.visibility, transform: m.el.style.transform, origin: m.el.style.transformOrigin };
            m.el.style.visibility = 'visible';
            m.el.style.transformOrigin = m.ax + 'px ' + m.ay + 'px';
            return m;
          });
          markerLayer.classList.add('hk-route-zooming-img');
        }
        // 확대 첫 프레임부터 맞춘다(다음 프레임을 기다리면 첫 프레임만 어긋난다).
        watch(tileHost());
        apply();
        frame();
      }
      function stop() {
        if (!active) return;
        active = false;
        hostObserver.disconnect();
        hostEl = null;
        lineLayer.classList.remove('hk-route-zooming');
        if (markerLayer) {
          markerLayer.classList.remove('hk-route-zooming-img');
          if (savedImg) {
            markerLayer.style.zoom = savedImg.zoom;
            markerLayer.style.left = savedImg.left;
            markerLayer.style.top = savedImg.top;
            markerLayer.style.transform = savedImg.transform;
            markerLayer.style.transformOrigin = savedImg.origin;
          }
          marks.forEach(function(m) {
            m.el.style.visibility = m.prev.visibility;
            m.el.style.transform = m.prev.transform;
            m.el.style.transformOrigin = m.prev.origin;
          });
          marks = [];
          savedImg = null;
        }
        if (saved) {
          lineLayer.style.zoom = saved.zoom;
          lineLayer.style.left = saved.left;
          lineLayer.style.top = saved.top;
          lineLayer.style.transform = saved.transform;
          lineLayer.style.transformOrigin = saved.origin;
        }
        saved = null;
        paths.forEach(function(p) { p.el.style.strokeWidth = p.inline; });
        paths = [];
      }
      // 네이버가 인라인 display 를 바꿀 때만 반응한다(우리 zoom 쓰기는 display 를 바꾸지 않아 다시 부르지 않는다).
      new MutationObserver(function() {
        if (lineLayer.style.display === 'none') start();
        else stop();
      }).observe(lineLayer, { attributes: true, attributeFilter: ['style'] });
      // 경로를 지우면 되돌린다(다음 확대에서 빈 층을 억지로 보이지 않게).
      var clearRouteOverlaysBase = clearRouteOverlays;
      clearRouteOverlays = function() { stop(); clearRouteOverlaysBase(); };
    })();
`

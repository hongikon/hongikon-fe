/** 카메라: 눌러 보기 이동(`focusOn`)·취소(`cancelFocus`)와 부드러운 확대 흉내(`smoothZoom`). */
export const cameraScript = /* js */ `
    // 하나를 눌러 볼 때(건물·제휴·편의시설·제보·검색) 항상 같은 배율로 그 자리를 가운데에 둔다.
    // 누른 지점으로 카메라를 부드럽게 옮긴다(예전엔 setCenter·setZoom 으로 한 번에 순간이동해 화면이 확 바뀌었다).
    // 네이버 지도 웹 API 는 확대 단계 변경을 애니메이션하지 않고 이동(panTo)만 부드럽게 움직인다. 그래서
    // 1) 지금 확대 단계 그대로 지점까지 미끄러지듯 이동하고 2) 도착한 다음 넘겨받은 확대 단계(검색·알림)까지
    // 한 단계씩 잠깐 간격을 두고 들어간다. 지점은 아래에서 올라오는 시트에 가리지 않게 화면 가운데보다 조금 위(13%)에 둔다.
    var focusToken = 0;
    function centerFor(point, zoom) {
      try {
        var proj = map.getProjection();
        var world = proj.fromCoordToPoint(point);
        var dy = (map.getSize().height * 0.13) / Math.pow(2, zoom);
        return proj.fromPointToCoord(new naver.maps.Point(world.x, world.y + dy));
      } catch (e) {
        return point;
      }
    }
    // 이동이 끝나길 기다리는 'idle' 리스너. 다음 focusOn·취소 때 떼어 낸다.
    // 이미 그 자리에 있으면 panTo 가 움직이지 않아 idle 이 안 나고, 남은 리스너가 나중의 엉뚱한 idle(칩 맞춤·휠 축소)에
    // 불려 옛 지점으로 19배 확대해 버렸다(10-07 점검).
    var focusIdleListener = null;
    function clearFocusIdle() {
      if (focusIdleListener) { naver.maps.Event.removeListener(focusIdleListener); focusIdleListener = null; }
    }
    // 진행 중인 '눌러 보기' 이동·확대를 멈춘다. 지도를 끌거나 휠·두 손가락으로 확대할 때, 그리고 앱이 카메라를 직접 옮길 때
    // (칩 맞춤 fitToBounds, 경로 닫기, 학사모 돌아가기) 부른다. 안 부르면 늦게 끝난 확대가 새 카메라를 덮어 옛 핀으로 되돌아갔다.
    // 학사모 버튼은 페이지 전역을 직접 만지는 스크립트라 window.cancelFocus 로 부른다(옛 map.html 에는 없어 확인하고 부른다).
    function cancelFocus() {
      focusToken++;
      clearFocusIdle();
      stopZoomAnim();
    }
    function focusOn(lat, lng, zoom) {
      cancelFocus();
      var token = focusToken;
      // 핀을 눌렀을 때(zoom 없음)는 확대하지 않고 지금 배율 그대로 가운데로만 옮긴다(10-27 요청 — 누를 때마다 19까지 들어가 답답했다).
      // 검색·알림처럼 앱이 배율을 넘겨줄 때만 그 배율로 들어간다.
      var target = typeof zoom === 'number' ? zoom : Math.round(map.getZoom());
      var point = new naver.maps.LatLng(lat, lng);
      var center = centerFor(point, target);
      var stepIn = function() {
        if (token !== focusToken) return;
        var z = map.getZoom();
        if (Math.round(z) === target) return;
        map.setZoom(z < target ? z + 1 : z - 1);
        map.setCenter(center);
        setTimeout(stepIn, 110);
      };
      var arrived = false;
      var arrive = function() {
        if (arrived || token !== focusToken) return;
        arrived = true;
        clearFocusIdle();
        if (!smoothZoom(target, center, point, token)) setTimeout(stepIn, 60);
      };
      var panTarget = centerFor(point, map.getZoom());
      var samePlace = false;
      try {
        var proj = map.getProjection();
        var a = proj.fromCoordToOffset(panTarget);
        var c = proj.fromCoordToOffset(map.getCenter());
        samePlace = Math.abs(a.x - c.x) < 1 && Math.abs(a.y - c.y) < 1;
      } catch (e) {}
      // 이미 그 자리면 옮길 것이 없으니 바로 확대 단계로 넘어간다.
      if (samePlace) { setTimeout(arrive, 0); return; }
      focusIdleListener = naver.maps.Event.addListener(map, 'idle', arrive);
      // 경계(maxBounds)에 막혀 거의 안 움직이는 등 idle 이 안 오는 경우에도 확대는 이어 간다.
      setTimeout(arrive, 900);
      map.panTo(panTarget, { duration: 420, easing: 'easeOutCubic' });
    }
    // 확대를 부드럽게 보이게 하는 흉내: 지도 타일 층만 CSS 로 목표 배율까지 0.34초 동안 키운 뒤, 끝에 실제 확대 단계로 바꾼다.
    // 그동안 마커·이름표 층은 잠깐 흐려졌다 돌아온다(타일만 커지는 동안 마커가 제자리에 남아 어긋나 보이지 않게).
    // 타일 층을 못 찾으면 false 를 돌려 한 단계씩 들어가는 방식으로 대신한다.
    function tileLayer() {
      var el = map.getElement();
      var imgs = Array.prototype.filter.call(el.querySelectorAll('img'), function(img) {
        return img.width >= 128 && img.height >= 128;
      });
      if (imgs.length === 0) return null;
      var node = imgs[0].parentElement;
      while (node && node !== el) {
        var all = true;
        for (var i = 0; i < imgs.length; i++) { if (!node.contains(imgs[i])) { all = false; break; } }
        if (all) return node;
        node = node.parentElement;
      }
      return null;
    }
    // 가장 최근에 시작한 확대 흉내 번호. 앞선 것이 늦게 끝나며 마커 층을 다시 켜서 새 확대 도중에 마커가 어긋나 보이지 않게 한다.
    var zoomAnimSeq = 0;
    // 지금 키우고 있는 타일 층을 바로 원래대로 돌리는 함수(없으면 null). 도중에 다른 곳을 누르거나 지도를 끌면 부른다.
    // 키운 층에 transition 이 걸린 채 네이버가 새 위치를 쓰면, 웹킷에선 8배 화면이 엉뚱한 곳으로 미끄러지며 0.2초쯤 보였다(10-07 시뮬레이터 점검).
    var stopZoomAnimFn = null;
    function stopZoomAnim() {
      var fn = stopZoomAnimFn;
      stopZoomAnimFn = null;
      if (fn) fn();
    }
    function smoothZoom(target, center, point, token) {
      var z = map.getZoom();
      if (Math.round(z) === target) return true;
      var layer = tileLayer();
      if (!layer || !layer.style || typeof layer.getBoundingClientRect !== 'function') return false;
      var panes = map.getPanes ? map.getPanes() : {};
      var overlays = [panes.overlayLayer, panes.overlayImage, panes.floatPane].filter(Boolean);
      // 길찾기 선(11-30 요청): 예전엔 선 층(overlayLayer)도 마커처럼 확대하는 동안 감췄다가 다시 보여, 선이 잠깐 사라졌다 나타났다.
      // 경로·통제 구간 선이 있으면 그 층은 감추지 않고 타일과 같은 배율로 같이 키우고, 선 굵기는 지금 배율로 나눠
      // 화면에서는 같은 굵기로 보이게 한다(네이버도 확대 단계가 바뀌면 선 굵기를 화면 픽셀로 유지한다).
      var lineLayer = panes.overlayLayer && panes.overlayLayer.style
        && (routePolylines.length > 0 || restrictionOverlays.length > 0) ? panes.overlayLayer : null;
      if (lineLayer) overlays = overlays.filter(function(o) { return o !== lineLayer; });
      // 손가락으로 확대한 뒤처럼 선 층이 타일 층 안에 들어 있으면 이미 같이 커지니 따로 키우지 않는다.
      var lineInTiles = !!lineLayer && layer.contains(lineLayer);
      var lineBase = lineLayer
        ? { transform: lineLayer.style.transform, origin: lineLayer.style.transformOrigin, transition: lineLayer.style.transition }
        : null;
      var lineApplied = null;
      // 확대 기준점 = 화면에서 핀이 있는 자리. fromCoordToOffset 의 원점은 지도를 끌 때마다 바뀌는 층 기준이라
      // 그 값을 그대로 쓰면 기준점이 핀에서 어긋나 핀이 가운데에 머물지 않고 옆으로 밀려나며 커졌다(10-07).
      // 지도 가운데와의 차이만 쓰면 원점과 상관없이 화면 위치가 나온다.
      var proj = map.getProjection();
      var pOff = proj.fromCoordToOffset(point);
      var cOff = proj.fromCoordToOffset(map.getCenter());
      var size = map.getSize();
      var sx = size.width / 2 + (pOff.x - cOff.x);
      var sy = size.height / 2 + (pOff.y - cOff.y);
      var lr = layer.getBoundingClientRect();
      var lrBefore = lr;
      var cr = map.getElement().getBoundingClientRect();
      var ox = sx - (lr.left - cr.left);
      var oy = sy - (lr.top - cr.top);
      var scale = Math.pow(2, target - z);
      var DURATION = 340;
      var animId = ++zoomAnimSeq;
      // 휠·손가락으로 확대 단계를 바꾼 뒤에는 옛 단계 타일 층이 남아 있어 위 tileLayer() 가 그 둘을 함께 품은 상위 층을 고른다.
      // Safari(웹킷)에서 네이버 지도는 이 층을 transform: matrix(...) 로 옮겨 지도 위치를 잡는데, 그 값을 scale 로 덮었다가
      // 끝에 '' 로 지워 버려 핀이 화면 위로 밀려나고 아래쪽 타일이 비었다(10-07 영상). 네이버가 써 둔 값 뒤에 배율만 덧붙이고,
      // 실제 확대 단계로 바꾸기 전에 원래 값으로 되돌려 네이버가 새로 쓰는 위치가 남게 한다.
      var base = { transform: layer.style.transform, origin: layer.style.transformOrigin, transition: layer.style.transition };
      layer.style.transformOrigin = ox + 'px ' + oy + 'px';
      layer.style.transition = 'transform ' + DURATION + 'ms cubic-bezier(0.22, 0.61, 0.36, 1)';
      if (lineLayer && !lineInTiles) {
        // 선 층의 자리는 타일 층과 다를 수 있어, 같은 화면 지점(sx, sy)을 이 층 기준으로 다시 잡는다.
        var llr = lineLayer.getBoundingClientRect();
        lineLayer.style.transformOrigin = (sx - (llr.left - cr.left)) + 'px ' + (sy - (llr.top - cr.top)) + 'px';
        lineLayer.style.transition = layer.style.transition;
      }
      // 선 굵기 맞추기: 매 프레임 실제로 커진 배율(transition 도중 값)을 읽어 원래 굵기를 그 배율로 나눈다.
      var Matrix = window.DOMMatrix || window.WebKitCSSMatrix;
      var scaleSource = lineLayer ? (lineInTiles ? layer : lineLayer) : null;
      var matrixScale = function(el) {
        try {
          var t = getComputedStyle(el).transform;
          if (!t || t === 'none' || !Matrix) return 1;
          var m = new Matrix(t);
          return Math.sqrt(m.a * m.a + m.b * m.b) || 1;
        } catch (e) { return 1; }
      };
      var lineScaleBase = scaleSource ? matrixScale(scaleSource) : 1;
      var linePaths = [];
      if (lineLayer) {
        Array.prototype.forEach.call(lineLayer.querySelectorAll('path, polyline, line'), function(el) {
          var w = parseFloat(el.getAttribute('stroke-width')) || parseFloat(getComputedStyle(el).strokeWidth);
          if (w > 0) linePaths.push({ el: el, width: w, inline: el.style.strokeWidth });
        });
      }
      var lineDone = linePaths.length === 0;
      var fitLineWidth = function() {
        if (lineDone) return;
        var s = matrixScale(scaleSource) / lineScaleBase;
        linePaths.forEach(function(p) { p.el.style.strokeWidth = (p.width / s) + 'px'; });
        requestAnimationFrame(fitLineWidth);
      };
      // 손가락으로 확대한 뒤에는 마커 층까지 위 타일 층 안에 들어 있어 함께 커진다. 그때 흐리게 사라지게 두면 핀이 몇 배로
      // 부풀었다 사라져 보여(10-07 앱 웹킷 점검) 그 경우엔 바로 감춘다.
      overlays.forEach(function(o) {
        o.style.transition = layer.contains(o) ? 'none' : 'opacity 120ms ease-out';
        o.style.opacity = '0';
      });
      // 다음 프레임에 배율을 바꿔야 transition 이 걸린다.
      // 넣은 값을 읽어 둔다. 끝날 때 값이 그대로면 원래 값으로 돌리고, 그사이 끌기 등으로 네이버가 새 위치를 써 뒀으면 그 값을 남긴다.
      var applied = null;
      var restored = false;
      var restore = function() {
        if (restored) return;
        restored = true;
        layer.style.transition = 'none';
        if (layer.style.transform === applied) layer.style.transform = base.transform;
        layer.style.transformOrigin = base.origin;
        void layer.offsetWidth; // 되돌린 배율이 애니메이션 없이 바로 먹게 한 번 계산시킨 뒤 transition 을 돌려놓는다.
        layer.style.transition = base.transition;
        if (lineLayer && !lineInTiles) {
          lineLayer.style.transition = 'none';
          if (lineLayer.style.transform === lineApplied) lineLayer.style.transform = lineBase.transform;
          lineLayer.style.transformOrigin = lineBase.origin;
          void lineLayer.offsetWidth;
          lineLayer.style.transition = lineBase.transition;
        }
        // 실제 확대 단계로 바꾸면 네이버가 새 단계에 맞춰 선을 다시 그리니, 넣어 둔 굵기는 원래대로 돌린다.
        lineDone = true;
        linePaths.forEach(function(p) { p.el.style.strokeWidth = p.inline; });
      };
      stopZoomAnimFn = function() {
        restore();
        if (animId === zoomAnimSeq) overlays.forEach(function(o) { o.style.transition = 'none'; o.style.opacity = '1'; });
      };
      requestAnimationFrame(function() {
        if (restored) return;
        layer.style.transform = (base.transform ? base.transform + ' ' : '') + 'scale(' + scale + ')';
        applied = layer.style.transform;
        if (lineLayer && !lineInTiles) {
          lineLayer.style.transform = (lineBase.transform ? lineBase.transform + ' ' : '') + 'scale(' + scale + ')';
          lineApplied = lineLayer.style.transform;
        }
        fitLineWidth();
      });
      setTimeout(function() {
        // 도중에 지도를 끌었거나 다른 곳을 눌렀으면(focusToken 이 바뀜) 확대는 하지 않으니 복사본도 덮지 않는다.
        // 예전엔 이때도 키워 둔 화면 복사본을 덮어, 끈 지도 위에 옛 확대 화면이 1초쯤 멈춰 보였다(10-07 앱 웹킷 점검).
        var stale = token !== focusToken || restored;
        if (!stale) stopZoomAnimFn = null;
        // 실제 확대 단계로 바꾸면 새 타일을 받는 동안 지도가 잠깐 하얗게 비었다(10-07). 키워 둔 화면을 복사해 위에 덮어 두고,
        // 새 타일이 다 그려지면(tilesloaded, 늦어도 0.9초) 복사본을 흐리게 걷어 낸다.
        var host = map.getElement();
        var ghost = null;
        if (!stale) try {
          var cr2 = host.getBoundingClientRect();
          ghost = document.createElement('div');
          // 복사본은 지도 층들 '아래'(z-index -1)에 깐다. 새 타일이 그려지는 자리부터 그 위를 덮고, 핀·마커도 복사본에 가리지 않는다.
          // 예전엔 맨 위에 덮고 0.9초 뒤 무조건 걷어 내, 타일이 늦거나 실패하면 회색 빈 지도만 남았다(10-07 사용자 화면).
          host.style.isolation = 'isolate';
          ghost.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:-1;';
          ghost.setAttribute('data-zoom-ghost', '1');
          var copy = layer.cloneNode(true);
          copy.style.position = 'absolute';
          copy.style.transition = 'none';
          // 네이버가 옮겨 둔 만큼(base.transform)은 아래 left·top(lrBefore)에 이미 들어 있으니 복사본엔 배율만 남긴다.
          copy.style.transform = 'scale(' + scale + ')';
          // 복사본은 같은 transform(배율·기준점)을 그대로 가져가므로, 키우기 전 상자 자리에 두면 지금 보이는 화면과 겹친다.
          copy.style.left = (lrBefore.left - cr2.left) + 'px';
          copy.style.top = (lrBefore.top - cr2.top) + 'px';
          ghost.appendChild(copy);
          host.appendChild(ghost);
        } catch (e) { ghost = null; }
        // 확대 단계를 바꾸기 전에 되돌린다. 바꾼 뒤에 지우면 그사이 네이버가 새로 써 둔 위치까지 지워진다.
        restore();
        if (!stale) {
          map.setZoom(target);
          map.setCenter(center);
        }
        var shown = false;
        var showOverlays = function() {
          if (shown) return;
          shown = true;
          if (animId === zoomAnimSeq) {
            overlays.forEach(function(o) { o.style.transition = 'opacity 180ms ease-in'; o.style.opacity = '1'; });
          }
        };
        var removeGhost = function(fade) {
          if (!ghost) return;
          var g = ghost;
          ghost = null;
          if (!fade) { if (g.parentNode) g.parentNode.removeChild(g); return; }
          g.style.transition = 'opacity 200ms ease-out';
          g.style.opacity = '0';
          setTimeout(function() { if (g.parentNode) g.parentNode.removeChild(g); }, 220);
        };
        if (stale) { showOverlays(); return; }
        // 마커 층은 전처럼 타일이 다 오거나 늦어도 0.9초면 돌려놓는다.
        naver.maps.Event.once(map, 'tilesloaded', function() { setTimeout(showOverlays, 30); });
        setTimeout(showOverlays, 900);
        // 복사본은 새 타일이 화면 표본 지점을 모두 덮은 뒤에야 걷는다(늦어도 30초). 그사이 새 타일은 복사본 위로 그려지고,
        // 실패한 칸은 scheduleTileCheck 가 다시 받게 한다. 그 전에 카메라가 어떤 길로든 움직이면 복사본은 옛 화면이니 바로 걷는다.
        var startedAt = new Date().getTime();
        var moveListeners = [];
        var finish = function(fade) {
          moveListeners.forEach(function(l) { naver.maps.Event.removeListener(l); });
          moveListeners = [];
          removeGhost(fade);
          if (stopZoomAnimFn === cancelGhost) stopZoomAnimFn = null;
        };
        var check = function() {
          if (!ghost) return true;
          var full = tileCoverage() >= 1;
          if (!full && new Date().getTime() - startedAt < 30000) return false;
          finish(true);
          return true;
        };
        var loop = function() { if (!check()) setTimeout(loop, 150); };
        // 도중에 지도를 끌거나 다른 곳을 누르면 복사본(옛 자리 화면)은 바로 걷는다.
        var cancelGhost = function() { finish(false); showOverlays(); };
        if (ghost) {
          stopZoomAnimFn = cancelGhost;
          naver.maps.Event.once(map, 'tilesloaded', function() { setTimeout(check, 30); });
          setTimeout(function() {
            if (!ghost) return;
            moveListeners = [
              naver.maps.Event.addListener(map, 'zoom_changed', cancelGhost),
              naver.maps.Event.addListener(map, 'center_changed', cancelGhost),
              naver.maps.Event.addListener(map, 'size_changed', cancelGhost),
            ];
          }, 60);
          setTimeout(loop, 300);
        }
      }, DURATION + 20);
      return true;
    }
`

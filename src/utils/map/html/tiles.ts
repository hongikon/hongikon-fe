/** 지도 타일: 화면이 타일로 덮였는지 재고(`tileCoverage`), 받기에 실패한 타일을 다시 받게 한다(`scheduleTileCheck`). */
export const tilesScript = /* js */ `
    // 화면이 실제로 그려진 타일로 덮였는지(0~1). 지도 위 4×4 표본 지점마다 그 아래에 다 받은 타일 그림이 있는지 본다.
    // 네이버는 타일을 못 받으면 그 자리에 투명한 1px 그림(dot.gif)을 넣으니 크기(naturalWidth)로 거른다.
    function tileCoverage() {
      var el = map.getElement();
      var r = el.getBoundingClientRect();
      var left = Math.max(r.left, 0), top = Math.max(r.top, 0);
      var right = Math.min(r.right, window.innerWidth), bottom = Math.min(r.bottom, window.innerHeight);
      if (right - left < 10 || bottom - top < 10 || typeof document.elementsFromPoint !== 'function') return 1;
      var hit = 0, n = 0;
      for (var i = 1; i <= 4; i++) {
        for (var j = 1; j <= 4; j++) {
          n++;
          var els = document.elementsFromPoint(left + (right - left) * i / 5, top + (bottom - top) * j / 5);
          for (var k = 0; k < els.length; k++) {
            var e = els[k];
            if (e.tagName === 'IMG' && e.complete && e.naturalWidth >= 64 && el.contains(e)) { hit++; break; }
          }
        }
      }
      return hit / n;
    }
    // 지도 안 타일 그림 상태. failed: 받기에 실패해 투명 1px 그림으로 바뀐 칸, pending: 아직 받는 중인 칸.
    function tileState() {
      var imgs = map.getElement().querySelectorAll('img');
      var failed = 0, pending = 0;
      for (var i = 0; i < imgs.length; i++) {
        var img = imgs[i];
        if (img.width < 128 || img.height < 128) continue;
        if (img.closest && img.closest('[data-zoom-ghost]')) continue;
        if (!img.complete) pending++;
        else if (img.naturalWidth < 64) failed++;
      }
      return { failed: failed, pending: pending };
    }
    // 네이버는 한 번 실패한 타일을 다시 받지 않아, 망이 잠깐 끊기면 회색 빈 칸이 계속 남았다(10-07 사용자 화면).
    // 타일 받기가 끝났는데(tilesloaded·idle 뒤) 실패한 칸이 있으면 map.refresh() 로 다시 받게 한다. 간격을 2.5초씩 늘려
    // 15초까지 벌리고, 실패한 칸이 남아 있는 동안 계속 해 본다(망이 돌아오면 저절로 채워지게).
    // 아직 받는 중인 칸만 있으면(느린 망) 다시 받게 하지 않는다 — 처음부터 다시 받느라 더 늦어진다.
    var tileRetryTimer = null;
    var tileRetryCount = 0;
    var tileRetryLastAt = 0;
    function scheduleTileCheck(delay) {
      if (tileRetryTimer) clearTimeout(tileRetryTimer);
      // 다시 받은 뒤 곧바로 오는 tilesloaded·idle 이 간격을 줄여 연달아 다시 받지 않게, 정해 둔 간격은 지킨다.
      if (tileRetryCount > 0) {
        var wait = Math.min(2500 * tileRetryCount, 15000) - (new Date().getTime() - tileRetryLastAt);
        if (wait > delay) delay = wait;
      }
      tileRetryTimer = setTimeout(function() {
        tileRetryTimer = null;
        var stt = tileState();
        if (stt.failed === 0) { if (stt.pending === 0) tileRetryCount = 0; return; }
        if (typeof map.refresh !== 'function') return;
        if (document.hidden) { scheduleTileCheck(5000); return; }
        tileRetryCount++;
        tileRetryLastAt = new Date().getTime();
        map.refresh();
        scheduleTileCheck(0);
      }, delay);
    }
    naver.maps.Event.addListener(map, 'tilesloaded', function() { scheduleTileCheck(500); });
    // 카메라가 다른 자리에서 멈추면 다시 4번까지 해 볼 수 있다(오래 끊겼다 돌아온 뒤에도 다시 받게).
    var tileRetryAt = '';
    naver.maps.Event.addListener(map, 'idle', function() {
      var c = map.getCenter();
      var at = map.getZoom() + ':' + c.lat().toFixed(6) + ':' + c.lng().toFixed(6);
      if (at !== tileRetryAt) { tileRetryAt = at; tileRetryCount = 0; }
      scheduleTileCheck(3000);
    });
    window.addEventListener('online', function() { tileRetryCount = 0; scheduleTileCheck(300); });
`

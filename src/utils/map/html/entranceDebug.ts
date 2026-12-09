import { ENTRANCE_CHECK_DATA } from '../../../debug/entranceCheckData'
import { PATH_EDGES, PATH_WAYPOINTS } from '../../../constants/pathNodes'
import { TEMP_ENTRANCE_NODES } from '../../../debug/tempEntranceNodes'
import type { Building } from '../../../types'

/** 임시: 출입구 좌표·실외 경로망 점검용 오버레이(`/temp/dots`, `/temp/path` 등 디버그 화면에서만 켠다).
 * 건물 데이터(서버)·pathNodes.ts 에 실 데이터가 반영되면 이 파일과 `src/debug/entranceCheckData.ts` 를 통째로 지운다. */
export function entranceDebugScript(buildings: readonly Building[], entranceDebugMode: 'off' | 'dots' | 'paths' | 'nodes'): string {
  return /* js */ `
    // ── 임시: 출입구 좌표 검증용 디버그 오버레이 ─────────────────────
    // 건물 데이터(서버)·pathNodes.ts 에 실 데이터로 반영되면 이 블록과
    // src/debug/entranceCheckData.ts 를 통째로 지운다.
    ${
      entranceDebugMode === 'dots'
        ? `(function () {
      var DATA = ${JSON.stringify(ENTRANCE_CHECK_DATA)};
      var infowindow = new naver.maps.InfoWindow({ anchorSkew: true });
      var byId = {};
      DATA.points.forEach(function(p) {
        var size = p.flag ? 16 : 12;
        var border = p.flag ? '2.5px solid #dc2626' : '1px solid #111827';
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(p.lat, p.lng),
          map: map,
          zIndex: 90,
          icon: {
            content: '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:' + p.color + ';border:' + border + ';box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>',
            anchor: new naver.maps.Point(size / 2, size / 2),
          },
        });
        byId[p.id] = { p: p, marker: marker };
        var resolveLine = p.resolveNote ? ('<div style="color:#b91c1c">' + p.resolveNote + '</div>') : '';
        var flagLine = p.flag ? '<div style="color:#dc2626;font-weight:600">수정 필요할 수 있음</div>' : '';
        var html = '<div style="padding:8px;font-size:12px;max-width:260px;line-height:1.5;">' +
          '<b>' + p.label + (p.canonical ? (' (' + p.canonical + ')') : '') + '</b> \\u00b7 ' + p.floor + '<br>' +
          p.lat.toFixed(7) + ', ' + p.lng.toFixed(7) + '<br>' +
          resolveLine + flagLine +
          '<div style="margin-top:4px;color:#374151;white-space:pre-wrap">' + String(p.note).replace(/</g, '&lt;') + '</div>' +
          '</div>';
        naver.maps.Event.addListener(marker, 'click', function() {
          infowindow.setContent(html);
          infowindow.open(map, marker);
        });
      });
      DATA.connections.forEach(function(c) {
        var a = byId[c.from], b = byId[c.to];
        if (!a || !b) return;
        var style = { color: '#2563eb', dash: 'shortdash' };
        if (c.kind === 'inferred') style = { color: '#f59e0b', dash: 'shortdot' };
        if (c.kind === 'lounge') style = { color: '#a855f7', dash: 'shortdash' };
        if (c.kind === 'exterior') style = { color: '#6b7280', dash: 'shortdot' };
        new naver.maps.Polyline({
          map: map,
          path: [new naver.maps.LatLng(a.p.lat, a.p.lng), new naver.maps.LatLng(b.p.lat, b.p.lng)],
          strokeColor: style.color, strokeWeight: 3, strokeOpacity: 0.85, strokeStyle: style.dash,
        });
      });
      DATA.indoorPaths.forEach(function(ip) {
        var path = ip.points.map(function(c) { return new naver.maps.LatLng(c[0], c[1]); });
        new naver.maps.Polyline({ map: map, path: path, strokeColor: '#059669', strokeWeight: 3, strokeOpacity: 0.9 });
      });
    })();`
        : entranceDebugMode === 'paths'
        ? `(function () {
      var DATA = ${JSON.stringify(ENTRANCE_CHECK_DATA)};
      var infowindow = new naver.maps.InfoWindow({ anchorSkew: true });
      // 지점 마커 없이 실내 경로 선만 그린다 - 경로 모양만 따로 확인할 때 씀.
      DATA.indoorPaths.forEach(function(ip) {
        var path = ip.points.map(function(c) { return new naver.maps.LatLng(c[0], c[1]); });
        var poly = new naver.maps.Polyline({ map: map, path: path, strokeColor: '#059669', strokeWeight: 4, strokeOpacity: 0.9 });
        naver.maps.Event.addListener(poly, 'click', function(e) {
          infowindow.setContent('<div style="padding:8px;font-size:12px;">' + ip.label + '</div>');
          infowindow.open(map, e.coord);
        });
      });
    })();`
        : entranceDebugMode === 'nodes'
        ? `(function () {
      var WAYPOINTS = ${JSON.stringify(PATH_WAYPOINTS)};
      var EDGES = ${JSON.stringify(PATH_EDGES)};
      var BUILDING_ENTRANCES = ${JSON.stringify(
        buildings
          .filter((b) => b.entrances && b.entrances.length > 0)
          .map((b) => ({ name: b.name, entrances: b.entrances })),
      )};
      var infowindow = new naver.maps.InfoWindow({ anchorSkew: true });

      // 연결 성분 구분(합집합-찾기). 본망과, 아직 안 이어진 갈래(56-60)를 색으로 가른다.
      var parent = {};
      WAYPOINTS.forEach(function(w) { parent[w.id] = w.id; });
      function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
      function union(a, b) { var ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; }
      EDGES.forEach(function(e) { union(e[0], e[1]); });

      var degree = {};
      WAYPOINTS.forEach(function(w) { degree[w.id] = 0; });
      EDGES.forEach(function(e) { degree[e[0]]++; degree[e[1]]++; });

      var byId = {};
      WAYPOINTS.forEach(function(w) { byId[w.id] = w; });

      var mainRoot = find(WAYPOINTS[0].id);
      var bounds = { swLat: Infinity, swLng: Infinity, neLat: -Infinity, neLng: -Infinity };

      WAYPOINTS.forEach(function(w) {
        bounds.swLat = Math.min(bounds.swLat, w.lat);
        bounds.swLng = Math.min(bounds.swLng, w.lng);
        bounds.neLat = Math.max(bounds.neLat, w.lat);
        bounds.neLng = Math.max(bounds.neLng, w.lng);
      });

      EDGES.forEach(function(e) {
        var a = byId[e[0]], b = byId[e[1]];
        if (!a || !b) return;
        var isMain = find(e[0]) === mainRoot;
        new naver.maps.Polyline({
          map: map,
          path: [new naver.maps.LatLng(a.lat, a.lng), new naver.maps.LatLng(b.lat, b.lng)],
          strokeColor: isMain ? '#1d4ed8' : '#d97706',
          strokeWeight: 3,
          strokeOpacity: 0.85,
          strokeStyle: isMain ? 'solid' : 'shortdash',
        });
      });

      WAYPOINTS.forEach(function(w) {
        var isMain = find(w.id) === mainRoot;
        var deg = degree[w.id];
        var color = isMain ? '#1d4ed8' : '#d97706';
        var size = deg >= 4 ? 14 : deg === 1 ? 11 : 8;
        var fill = deg === 1 ? '#fff' : color;
        var idLabel = w.id.replace('n', '');
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(w.lat, w.lng),
          map: map,
          zIndex: deg >= 4 ? 95 : 90,
          icon: {
            content: '<div style="position:relative;width:' + size + 'px;height:' + size + 'px;">'
              + '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:' + fill
              + ';border:2px solid ' + color + ';box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>'
              + '<span style="position:absolute;left:' + (size + 2) + 'px;top:-1px;font-size:10px;font-weight:700;'
              + 'color:#111827;background:rgba(255,255,255,0.85);padding:0 2px;border-radius:2px;white-space:nowrap;">'
              + idLabel + '</span></div>',
            anchor: new naver.maps.Point(size / 2, size / 2),
          },
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          infowindow.setContent(
            '<div style="padding:8px;font-size:12px;line-height:1.5;">'
            + '<b>' + w.id + '</b> &middot; deg ' + deg + (isMain ? '' : ' &middot; <span style="color:#d97706">floating branch</span>') + '<br>'
            + w.lat.toFixed(7) + ', ' + w.lng.toFixed(7)
            + '</div>'
          );
          infowindow.open(map, marker);
        });
      });

      BUILDING_ENTRANCES.forEach(function(building) {
        building.entrances.forEach(function(entrance) {
          bounds.swLat = Math.min(bounds.swLat, entrance.lat);
          bounds.swLng = Math.min(bounds.swLng, entrance.lng);
          bounds.neLat = Math.max(bounds.neLat, entrance.lat);
          bounds.neLng = Math.max(bounds.neLng, entrance.lng);

          var marker = new naver.maps.Marker({
            position: new naver.maps.LatLng(entrance.lat, entrance.lng),
            map: map,
            zIndex: 96,
            icon: {
              content: '<div style="position:relative;width:11px;height:11px;">'
                + '<div style="width:11px;height:11px;background:#a21caf;border:2px solid #fff;'
                + 'box-shadow:0 1px 3px rgba(0,0,0,0.4);transform:rotate(45deg);"></div>'
                + '<span style="position:absolute;left:13px;top:-2px;font-size:9px;font-weight:700;'
                + 'color:#a21caf;background:rgba(255,255,255,0.9);padding:0 2px;border-radius:2px;white-space:nowrap;">'
                + entrance.label + '</span></div>',
              anchor: new naver.maps.Point(5.5, 5.5),
            },
          });
          naver.maps.Event.addListener(marker, 'click', function() {
            infowindow.setContent(
              '<div style="padding:8px;font-size:12px;line-height:1.5;">'
              + '<b>' + building.name + '</b><br>'
              + '<span style="color:#a21caf">' + entrance.label + '</span> 출입구<br>'
              + entrance.lat.toFixed(7) + ', ' + entrance.lng.toFixed(7)
              + '</div>'
            );
            infowindow.open(map, marker);
          });
        });
      });

      // 임시 노드(src/debug/tempEntranceNodes.ts): 기존 출입구 라벨의 새 후보 좌표.
      // 초록 네모로 찍고, 같은 라벨의 기존 출입구(보라 마름모)까지 점선을 그어 차이를 본다.
      // 실내 전용 문은 속이 빈 네모. sameAs 가 있으면 가리키는 임시 노드 자리에 찍는다.
      var TEMP_NODES = ${JSON.stringify(TEMP_ENTRANCE_NODES)};
      var tempByKey = {};
      TEMP_NODES.forEach(function(t) { tempByKey[t.buildingName + '#' + t.label] = t; });
      TEMP_NODES.forEach(function(t) {
        var anchorNode = t.sameAs ? tempByKey[t.buildingName + '#' + t.sameAs] : null;
        var lat = anchorNode ? anchorNode.lat : t.lat;
        var lng = anchorNode ? anchorNode.lng : t.lng;
        bounds.swLat = Math.min(bounds.swLat, lat);
        bounds.swLng = Math.min(bounds.swLng, lng);
        bounds.neLat = Math.max(bounds.neLat, lat);
        bounds.neLng = Math.max(bounds.neLng, lng);

        var existing = null;
        BUILDING_ENTRANCES.forEach(function(b) {
          if (b.name !== t.buildingName) return;
          b.entrances.forEach(function(e) { if (e.label === t.label) existing = e; });
        });
        if (existing) {
          new naver.maps.Polyline({
            map: map,
            path: [new naver.maps.LatLng(existing.lat, existing.lng), new naver.maps.LatLng(lat, lng)],
            strokeColor: '#16a34a', strokeWeight: 2, strokeOpacity: 0.8, strokeStyle: 'shortdot',
          });
        }

        var fill = t.indoorOnly ? '#fff' : '#16a34a';
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(lat, lng),
          map: map,
          zIndex: 97,
          icon: {
            content: '<div style="position:relative;width:11px;height:11px;">'
              + '<div style="width:11px;height:11px;background:' + fill + ';border:2px solid #16a34a;'
              + 'box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>'
              + '<span style="position:absolute;left:13px;top:-2px;font-size:9px;font-weight:700;'
              + 'color:#16a34a;background:rgba(255,255,255,0.9);padding:0 2px;border-radius:2px;white-space:nowrap;">'
              + 'TEMP ' + t.label + '</span></div>',
            anchor: new naver.maps.Point(5.5, 5.5),
          },
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          infowindow.setContent(
            '<div style="padding:8px;font-size:12px;line-height:1.5;">'
            + '<b>' + t.buildingName + '</b> &middot; <span style="color:#16a34a">임시 노드</span><br>'
            + t.label + (t.indoorOnly ? ' (실내 전용 문)' : '') + '<br>'
            + '받은 좌표 ' + t.lat.toFixed(7) + ', ' + t.lng.toFixed(7) + ' / 3번째 값 ' + t.raw3 + '<br>'
            + (t.sameAs ? ('지도 표시는 ' + t.sameAs + ' 위경도와 동일<br>') : '')
            + (existing ? ('기존 좌표 ' + existing.lat.toFixed(7) + ', ' + existing.lng.toFixed(7) + '<br>') : '')
            + (t.note ? ('<span style="color:#374151">' + t.note + '</span>') : '')
            + '</div>'
          );
          infowindow.open(map, marker);
        });
      });

      fitToBounds(bounds);
    })();`
        : ''
    }
    // ── 임시 블록 끝 ─────────────────────────────────────────────
`
}

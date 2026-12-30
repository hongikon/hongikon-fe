import { COLORS } from '../../../constants/colors'
import { REPORT_PIN_CATEGORY_ICONS, REPORT_PIN_MEGAPHONE } from '../../../constants/reportPinIcons'

/** 제보 핀: 확성기·분류 아이콘 배지와 다시 그리기(`renderReports`). */
export const reportsScript = /* js */ `
    // ── 제보 표시 ───────────────────────────────────────────
    // 지금 벌어지는 일이라 다른 마커보다 눈에 먼저 띄어야 한다. zIndex 를 가장
    // 높게 두고, 배지에 옅은 테두리 링을 둘러 '살아있는 정보'로 읽히게 한다.
    // 모양은 시안 A(ui-shots/report-pin/options.html): 메인 컬러 원 + 흰 확성기, 오른쪽 아래 작은 흰 원에
    // 카테고리 아이콘. 카테고리는 색이 아니라 아이콘으로만 가른다(앱 색 기조 통일).
    // 예정 제보(item.upcoming)는 속이 흰 배지 + 메인 컬러 점선 테두리로, 지금 진행 중인 제보와 한눈에 갈린다.
    var REPORT_PIN_COLOR = '${COLORS.primary}';
    var REPORT_PIN_MEGAPHONE = ${JSON.stringify(REPORT_PIN_MEGAPHONE)};
    var REPORT_PIN_CATEGORY_ICONS = ${JSON.stringify(REPORT_PIN_CATEGORY_ICONS)};

    function reportPinSVG(inner, size, fill) {
      return '<svg viewBox="0 0 512 512" width="' + size + '" height="' + size + '" fill="' + fill
        + '" style="display:block;">' + inner + '</svg>';
    }

    function reportLabelHTML(item, showTag) {
      var badge = 30;
      var color = REPORT_PIN_COLOR;
      // 앱보다 서버가 먼저 새 카테고리를 내려보내도 '기타' 아이콘으로 그린다(reportCategoryMeta 와 같은 처리).
      var categoryIcon = Object.prototype.hasOwnProperty.call(REPORT_PIN_CATEGORY_ICONS, item.category)
        ? REPORT_PIN_CATEGORY_ICONS[item.category]
        : REPORT_PIN_CATEGORY_ICONS.ETC;
      var circle = item.upcoming
        ? '<div style="width:' + badge + 'px;height:' + badge + 'px;border-radius:50%;box-sizing:border-box;'
          + 'background:#fff;border:2px dashed ' + color + ';box-shadow:0 2px 6px rgba(0,0,0,0.22);'
          + 'display:flex;align-items:center;justify-content:center;">'
          + reportPinSVG(REPORT_PIN_MEGAPHONE, 16, color) + '</div>'
        : '<div style="width:' + badge + 'px;height:' + badge + 'px;border-radius:50%;'
          + 'background:' + color + ';box-shadow:0 2px 6px rgba(0,0,0,0.3),0 0 0 3px rgba(255,255,255,0.95);'
          + 'display:flex;align-items:center;justify-content:center;">'
          + reportPinSVG(REPORT_PIN_MEGAPHONE, 16, '#fff') + '</div>';
      var categoryEl = '<div style="position:absolute;right:-7px;bottom:-5px;width:17px;height:17px;border-radius:50%;'
        + 'box-sizing:border-box;background:#fff;border:1.5px solid ' + color + ';'
        + 'display:flex;align-items:center;justify-content:center;">'
        + reportPinSVG(categoryIcon, 10, color) + '</div>';
      var badgeEl = '<div style="position:relative;width:' + badge + 'px;height:' + badge + 'px;pointer-events:auto;">'
        + hitHalo(8) + circle + categoryEl + '</div>';

      // HOT(최근 60분 🔥 5개 이상) 제보는 배지 오른쪽 위에 흰 원 + 🔥 불꽃(FINAL.md 지도 마커: 불꽃 #0B1A8C, 안쪽 흰색)을 붙인다.
      if (item.hot) {
        badgeEl = '<div style="position:relative;width:' + badge + 'px;height:' + badge + 'px;">' + badgeEl
          + '<div style="position:absolute;top:-8px;right:-11px;width:20px;height:20px;border-radius:50%;background:#fff;'
          + 'box-shadow:0 1px 4px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">'
          + '<svg viewBox="0 4 64 52" width="13" height="13" style="display:block;">'
          + '<path fill="#0B1A8C" d="M32 3c4 10 16 15 16 30 0 10-7 18-16 18s-16-8-16-18c0-8 5-12 7-18 2 5 4 7 7 8-1-8 0-13 2-20z"/>'
          + '<path fill="#fff" d="M31 25c3 6 8 9 8 16 0 5-3 8-7 8s-7-3-7-8c0-4 2-6 3-9 1 2 2 3 4 4-1-4-1-8-1-11z"/>'
          + '</svg></div></div>';
      }

      // 오른쪽 아래 카테고리 배지(-5px)가 이름에 닿지 않게 3px 대신 5px 띄운다(renderReports 의 boxH 와 맞춤).
      // 이름도 누르면 그 제보가 열린다(배지만 맞히기 어려웠다).
      var nameEl = '<div style="margin-top:5px;white-space:nowrap;max-width:150px;overflow:hidden;pointer-events:auto;'
        + 'text-overflow:ellipsis;font-family:' + PARTNER_FONT
        + ';font-size:11.5px;font-weight:700;color:' + (item.upcoming ? '#4b5563' : '#1f2937') + ';letter-spacing:-0.2px;'
        + 'text-shadow:0 0 3px #fff,0 0 2px #fff,0 1px 1px rgba(255,255,255,0.9);">'
        + escapeHTML(item.label) + '</div>';

      // 둘째 줄(11-08): 여러 날 제보의 오늘 상태('오늘 14:00 시작'·'운영 중 · 18:00까지'), 끝나기 30분 안이면 '곧 종료 · 18:00'.
      var subEl = item.sub
        ? '<div style="margin-top:1px;white-space:nowrap;max-width:150px;overflow:hidden;pointer-events:auto;'
          + 'text-overflow:ellipsis;font-family:' + PARTNER_FONT + ';font-size:10.5px;font-weight:'
          + (item.ending ? '700' : '600') + ';color:' + (item.ending ? color : '#4b5563') + ';letter-spacing:-0.2px;'
          + 'text-shadow:0 0 3px #fff,0 0 2px #fff,0 1px 1px rgba(255,255,255,0.9);">'
          + escapeHTML(item.sub) + '</div>'
        : '';

      var tagEl = showTag
        ? '<div style="margin-top:1px;white-space:nowrap;max-width:150px;overflow:hidden;pointer-events:auto;'
          + 'text-overflow:ellipsis;font-family:' + PARTNER_FONT + ';font-size:10.5px;font-weight:600;color:#4b5563;'
          + 'letter-spacing:-0.2px;text-shadow:0 0 3px #fff,0 0 2px #fff,0 1px 1px rgba(255,255,255,0.9);">'
          + escapeHTML(item.tag) + '</div>'
        : '';

      return '<div style="display:flex;flex-direction:column;align-items:center;width:100%;pointer-events:none;">'
        + badgeEl + nameEl + tagEl + subEl + '</div>';
    }

    function removeReportOverlays() {
      reportMarkers.forEach(function(marker) { marker.setMap(null); });
      reportMarkers = [];
    }

    function selectReportPin(selection) {
      selectedReportPin = selection;
      renderReports(reportItems);
    }

    function renderReports(items) {
      removeReportOverlays();
      reportItems = items;
      var boxW = 160;
      var padTop = 3;
      var badge = 30;
      var boxH = padTop + badge + 5 + 18;

      items.forEach(function(item) {
        var selected = !!selectedReportPin && selectedReportPin.id === item.id && selectedReportPin.pin === item.pin;
        var showTag = selected && !!item.tag;
        var itemH = boxH + (item.sub ? 15 : 0) + (showTag ? 15 : 0);
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(item.lat, item.lng),
          map: map,
          // 진행 중 제보가 예정 제보 위로 오게 한다.
          // HOT 제보는 다른 제보 위로 올린다.
          zIndex: selected ? 320 : item.upcoming ? 290 : item.hot ? 310 : 300,
          icon: {
            content: '<div style="width:' + boxW + 'px;padding-top:' + padTop + 'px;pointer-events:none;">'
              + reportLabelHTML(item, showTag) + '</div>',
            size: new naver.maps.Size(boxW, itemH),
            anchor: new naver.maps.Point(boxW / 2, padTop + badge / 2),
          },
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          if (pickerActive) return;
          lastMarkerClickAt = new Date().getTime();
          focusOn(item.lat, item.lng);
          post({ type: 'reportTap', id: item.id, pin: item.pin });
          // 누른 마커를 그 클릭 처리 안에서 지우지 않게 다음 틱에 다시 그린다.
          if (item.pin !== undefined) setTimeout(function() { selectReportPin({ id: item.id, pin: item.pin }); }, 0);
        });
        tapOnlyBadge(marker);
        reportMarkers.push(marker);
      });
    }
`

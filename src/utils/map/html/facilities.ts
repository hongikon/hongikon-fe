import { PARTNER_BADGE_SIZE_PX } from '../../../constants/map'

/** 편의시설 핀: 종류별 아이콘, 이용 불가 표시(`banBadgeHTML`), 다시 그리기(`renderFacilities`). */
export const facilitiesScript = /* js */ `
    // ── 편의시설 표시 ───────────────────────────────────────
    // 배지는 원형이다. 제휴(둥근 사각형)·건물(물방울)과 모양으로 구분된다.
    // 좌표는 건물 좌표를 그대로 쓰므로, 한 건물의 같은 종류는 네이티브 쪽
    // facilityMarkers() 가 이미 하나로 묶어 보낸다(핀이 겹치지 않게).
    var FACILITY_ICONS = {
      '프린터': partnerSVG('<path d="M7.5 3h9v3.6h-9z"/><path d="M5 8.2h14a2 2 0 0 1 2 2v5.2h-3.5v-2.6h-11v2.6H3v-5.2a2 2 0 0 1 2-2z"/><path d="M8.5 15.2h7V21h-7z"/>'),
      '정수기': partnerSVG('<path d="M12 2.4S5.6 9.9 5.6 14.1a6.4 6.4 0 0 0 12.8 0C18.4 9.9 12 2.4 12 2.4z"/>'),
      // 열람실: 펼친 책. 마주 본 두 페이지로 그려야 작은 크기에서도 책으로 읽힌다.
      '열람실': partnerSVG('<path d="M11.2 6.4C9.3 5 6.7 4.2 3.8 4.1v13.6c2.9.1 5.5.9 7.4 2.3V6.4z"/><path d="M12.8 6.4v13.6c1.9-1.4 4.5-2.2 7.4-2.3V4.1c-2.9.1-5.5.9-7.4 2.3z"/>'),
      // 스터디룸: 겹친 두 말풍선(토론). 개인 학습 위주인 열람실(펼친 책)과 갈린다.
      '스터디룸': partnerSVG('<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v6A1.5 1.5 0 0 1 13.5 12H9l-3.2 2.6V12H4.5A1.5 1.5 0 0 1 3 10.5v-6z"/><path d="M9 9.5A1.5 1.5 0 0 1 10.5 8h9A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H15l-3.2 2.6V17H10.5A1.5 1.5 0 0 1 9 15.5v-6z"/>'),
      '학생처': partnerSVG('<path d="M9.2 11.4a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zm0 1.7c-3.1 0-6.2 1.6-6.2 3.5V19.4h12.4v-2.8c0-1.9-3.1-3.5-6.2-3.5z"/><path d="M17.2 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm.6 1.6c-.9 0-1.7.1-2.4.4 1.3.9 2 2 2 3.1v2.8h5.2v-2.7c0-1.8-2.4-3.2-4.8-3.6z"/>'),
      // 학과사무실: 창이 난 사무동 건물. 사람 실루엣인 학생처와 한눈에 갈린다.
      '학과사무실': partnerSVG('<path fill-rule="evenodd" d="M3.5 2.5h11v19h-11v-19zm2.4 2.4v2.2h2.2V4.9H5.9zm3.9 0v2.2H12V4.9H9.8zM5.9 9v2.2h2.2V9H5.9zm3.9 0v2.2H12V9H9.8zm-3.9 4.1v2.2h2.2v-2.2H5.9zm3.9 0v2.2H12v-2.2H9.8zM7.6 17.4v4.1h2.8v-4.1H7.6z"/><path d="M15.8 8.5h4.7v13h-4.7z"/>'),
      '카페': partnerSVG('<path d="M4 5h11v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V5z"/><path d="M15 6h2.6a2.4 2.4 0 0 1 0 4.8H15V8.9h2.6a.3.3 0 0 0 0-.7H15V6z"/><rect x="3" y="18" width="13" height="1.9" rx="1"/>'),
      // 증명서 발급: 창구에서 받는 것이라 도장 찍힌 메달·리본으로 그린다.
      // 기기에서 뽑는 '프린터'와 한눈에 갈리는 모양이어야 한다.
      '증명서 발급': partnerSVG('<path fill-rule="evenodd" d="M12 1.6a5.6 5.6 0 1 0 0 11.2 5.6 5.6 0 0 0 0-11.2zm0 2.4 1.2 2.5 2.7.4-2 1.9.5 2.7L12 10.2 9.6 11.5l.5-2.7-2-1.9 2.7-.4L12 4z"/><path d="M8.1 14.1 6.2 22.4l5.8-2.8 5.8 2.8-1.9-8.3a7.6 7.6 0 0 1-7.8 0z"/>'),
      '식당': partnerSVG('<path d="M6.6 3h1.3v6h1V3h1.3v6h1V3h1.3v6a3 3 0 0 1-2 2.8V21H8.6v-9.2a3 3 0 0 1-2-2.8V3zM16.6 3c1.4 0 2.5 2.3 2.5 5.3 0 2.4-.9 3.7-1.9 4.1V21h-1.3V3z"/>'),
      // 편의점: 차양(위) + 문 자리를 뚫은(evenodd) 매대 박스로, 식당(그릇)과 한눈에 갈린다.
      '편의점': partnerSVG('<path d="M3 4h18v3H3z"/><path fill-rule="evenodd" d="M4 9h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9zm6 4v7h4v-7h-4z"/>'),
      // 라운지: 등받이·팔걸이가 있는 소파. 휴식 공간임을 한눈에 알린다.
      '라운지': partnerSVG('<rect x="4" y="6" width="16" height="5" rx="1.5"/><rect x="3" y="11" width="18" height="5" rx="1"/><rect x="2" y="9" width="3" height="8" rx="1.5"/><rect x="19" y="9" width="3" height="8" rx="1.5"/><rect x="5" y="19" width="1.5" height="2"/><rect x="17.5" y="19" width="1.5" height="2"/>'),
      // 수면실(화면 이름 '휴게실'): 헤드보드·베개가 있는 침대. 라운지(소파)와 한눈에 갈린다.
      '수면실': partnerSVG('<rect x="2" y="4" width="3" height="15" rx="1"/><rect x="2" y="14" width="20" height="3" rx="1"/><rect x="4" y="9" width="6" height="4" rx="1.5"/><rect x="2" y="19" width="2" height="2"/><rect x="20" y="19" width="2" height="2"/>'),
      // 행사·전시: 상설 전시 공간이라 액자로 그린다. 속을 비워(evenodd)
      // 배지 색이 비쳐 보이게 해, 꽉 찬 다른 글리프와 구분된다.
      '행사·전시': partnerSVG('<path fill-rule="evenodd" d="M2.6 3h18.8v13.4H2.6V3zm2 2v9.4h14.8V5H4.6z"/><path d="M11 17.4h2v3.1h-2z"/><path d="M6.4 20.4h11.2V22H6.4z"/>'),
      // 흡연구역: 연기가 피어오르는 담배. '금연' 기호와 헷갈리지 않도록 사선을 넣지 않는다.
      '흡연구역': partnerSVG('<rect x="2" y="10.3" width="13" height="3.4" rx="1"/><circle cx="16.7" cy="12" r="1.9"/><circle cx="18.6" cy="8.6" r="1.1"/><circle cx="20.1" cy="6" r="0.8"/><circle cx="21.2" cy="3.8" r="0.6"/>'),
      // 은행·ATM: 지붕(삼각)과 기둥이 있는 은행 건물. 카드 모양은 작은 크기에서 프린터와 헷갈린다.
      '은행·ATM': partnerSVG('<path d="M12 2.5 2.5 7.6v1.9h19V7.6L12 2.5z"/><path d="M4.5 11h2.6v6.5H4.5zM10.7 11h2.6v6.5h-2.6zM16.9 11h2.6v6.5h-2.6z"/><path d="M2.5 19h19v2.5h-19z"/>'),
      // 엘리베이터: 위·아래 화살표. 층간 이동 시설임을 나타낸다.
      '엘리베이터': partnerSVG('<path d="M12 2l4 5H8l4-5z"/><path d="M12 22l-4-5h8l-4 5z"/><rect x="10.7" y="8" width="2.6" height="8" rx="1"/>')
    };

    // 이용 불가(11-22): 원 + 사선(Ionicons 'ban' 과 같은 모양). 시설 핀 오른쪽 위, 길찾기 지도의 막힌 곳에 쓴다.
    function banBadgeHTML(size) {
      return '<span style="width:' + size + 'px;height:' + size + 'px;display:block;border-radius:50%;background:#fff;'
        + 'box-shadow:0 1px 2px rgba(0,0,0,0.3);">'
        + '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">'
        + '<circle cx="12" cy="12" r="9" fill="none" stroke="#DC2626" stroke-width="3"/>'
        + '<path d="M5.6 5.6l12.8 12.8" stroke="#DC2626" stroke-width="3" stroke-linecap="round"/></svg></span>';
    }

    function facilityLabelHTML(marker) {
      var badge = ${PARTNER_BADGE_SIZE_PX};
      var glyph = Math.round(badge * 0.58);
      var iconSVG = FACILITY_ICONS[marker.kind] || PARTNER_ICONS['기타'];
      var closed = marker.unavailable === true;

      var badgeEl = '<div style="position:relative;width:' + badge + 'px;height:' + badge + 'px;border-radius:50%;'
        + 'background:' + (closed ? '#9AA0A6' : safeColor(marker.color, 'transparent')) + ';box-shadow:0 1px 4px rgba(0,0,0,0.28),0 0 0 2px #fff;'
        + 'pointer-events:auto;display:flex;align-items:center;justify-content:center;">'
        + hitHalo(10)
        + '<span style="width:' + glyph + 'px;height:' + glyph + 'px;display:block;">' + iconSVG + '</span>'
        + (closed ? '<span style="position:absolute;top:-5px;right:-6px;">' + banBadgeHTML(14) + '</span>' : '')
        + '</div>';

      // 이름도 누르면 그 시설이 열린다(배지만 맞히기 어려웠다).
      var nameEl = '<div style="margin-top:3px;white-space:nowrap;pointer-events:auto;font-family:' + PARTNER_FONT
        + ';font-size:11px;font-weight:600;color:' + (closed ? '#767676' : '#33363d') + ';letter-spacing:-0.2px;'
        + 'text-shadow:0 0 3px #fff,0 0 2px #fff,0 1px 1px rgba(255,255,255,0.9);">'
        + escapeHTML(marker.label) + (closed ? ' · 이용 불가' : '') + '</div>';

      return '<div style="display:flex;flex-direction:column;align-items:center;width:100%;pointer-events:none;">'
        + badgeEl + nameEl + '</div>';
    }

    function removeFacilityOverlays() {
      facilityMarkers.forEach(function(marker) { marker.setMap(null); });
      facilityMarkers = [];
    }

    function renderFacilities(markers) {
      removeFacilityOverlays();
      var boxW = 150;
      var padTop = 3;
      var badge = ${PARTNER_BADGE_SIZE_PX};
      var boxH = padTop + badge + 3 + 17;

      markers.forEach(function(item) {
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(item.lat, item.lng),
          map: map,
          zIndex: 150,
          icon: {
            content: '<div class="hk-pin" style="width:' + boxW + 'px;padding-top:' + padTop + 'px;pointer-events:none;">'
              + facilityLabelHTML(item) + '</div>',
            size: new naver.maps.Size(boxW, boxH),
            anchor: new naver.maps.Point(boxW / 2, padTop + badge / 2),
          },
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          if (pickerActive) return;
          lastMarkerClickAt = new Date().getTime();
          focusOn(item.lat, item.lng);
          post({ type: 'facilityTap', buildingName: item.buildingName });
        });
        tapOnlyBadge(marker);
        facilityMarkers.push(marker);
      });
    }
`

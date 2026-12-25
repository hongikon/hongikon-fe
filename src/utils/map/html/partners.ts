import { PARTNER_BADGE_SIZE_PX, PARTNER_BADGE_SIZE_SELECTED_PX, PARTNER_OVERLAP_CYCLE_PX } from '../../../constants/map'

/** 제휴 업체 핀: 배지·상호명 그리기, 선택, 겹친 핀 순회(`selectPartner`), 다시 그리기(`renderPartners`). */
export const partnersScript = /* js */ `
    // ── 제휴 업체 표시 ──────────────────────────────────────
    // 네이버 기본 지도 라벨처럼 [아이콘 배지] 위 + [상호명] 아래로 쌓는다.
    // 배지 크기는 미터가 아니라 화면 픽셀(${PARTNER_BADGE_SIZE_PX}px)로 고정한다.
    // 줌을 당기든 밀든 같은 크기로 보여야 하기 때문이다.
    // 아이콘은 WebView 안에서 아이콘 폰트를 못 쓰므로 인라인 SVG 로 그린다(이모지 미사용).
    var PARTNER_FONT = "'Pretendard','Apple SD Gothic Neo',-apple-system,'Malgun Gothic',sans-serif";

    function partnerSVG(inner) {
      return '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="#fff" style="display:block;">' + inner + '</svg>';
    }

    // 업종별 흰색 글리프. 색 배경 배지 위에 얹는다.
    var PARTNER_ICONS = {
      '카페': partnerSVG('<path d="M4 5h11v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V5z"/><path d="M15 6h2.6a2.4 2.4 0 0 1 0 4.8H15V8.9h2.6a.3.3 0 0 0 0-.7H15V6z"/><rect x="3" y="18" width="13" height="1.9" rx="1"/>'),
      '주점': partnerSVG('<path d="M7 3h10l-1.2 6.2A4 4 0 0 1 12.9 12v6H16v1.9H8V18h3.1v-6A4 4 0 0 1 8.2 9.2L7 3z"/>'),
      '음식': partnerSVG('<path d="M6.6 3h1.3v6h1V3h1.3v6h1V3h1.3v6a3 3 0 0 1-2 2.8V21H8.6v-9.2a3 3 0 0 1-2-2.8V3zM16.6 3c1.4 0 2.5 2.3 2.5 5.3 0 2.4-.9 3.7-1.9 4.1V21h-1.3V3z"/>'),
      '의료/미용': partnerSVG('<path fill-rule="evenodd" d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z"/>'),
      '문화': partnerSVG('<path fill-rule="evenodd" d="M22 10V6c0-1.1-.9-2-2-2H4c-1.1 0-1.99.9-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2zM13 17.5h-2v-2h2v2zm0-4.5h-2v-2h2v2zm0-4.5h-2v-2h2v2z"/>'),
      '기타': partnerSVG('<path fill-rule="evenodd" d="M12.7 3H20v7.3l-9 9L3.7 12l9-9zM16.4 6.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/>'),
      '교육': partnerSVG('<path d="M12 4L2 8.5l10 4.4 8-3.5V15h2V8.5z"/><path d="M6 12.2V16c0 1.6 2.7 2.9 6 2.9s6-1.3 6-2.9v-3.8l-6 2.6-6-2.6z"/>'),
      // 병원: 카테고리가 아니라 partner.mapIcon 으로 개별 지정한다(의료/미용 중 검진센터).
      // 초록 배지 + 흰 십자(녹십자)라는 보편 기호. 배지 색은 PARTNER_MAP_ICON_COLOR 에서 온다.
      '병원': partnerSVG('<path d="M13.7 4h-3.4a1 1 0 0 0-1 1v4.3H5a1 1 0 0 0-1 1v3.4a1 1 0 0 0 1 1h4.3V19a1 1 0 0 0 1 1h3.4a1 1 0 0 0 1-1v-4.3H19a1 1 0 0 0 1-1v-3.4a1 1 0 0 0-1-1h-4.3V5a1 1 0 0 0-1-1z"/>')
    };

    function partnerLabelHTML(partner, selected) {
      var badge = selected ? ${PARTNER_BADGE_SIZE_SELECTED_PX} : ${PARTNER_BADGE_SIZE_PX};
      var glyph = Math.round(badge * 0.6);
      var nameSize = selected ? 12 : 11;
      var nameColor = selected ? safeColor(partner.color) : '#33363d';
      var nameWeight = selected ? 700 : 600;
      var iconSVG = PARTNER_ICONS[partner.iconKey] || PARTNER_ICONS['기타'];
      // 같은 건물 업체가 묶인 핀: 배지 모서리에 업체 수, 상호명은 대표 한 곳 + "외 N곳".
      var memberCount = partner.memberIds ? partner.memberIds.length : 1;
      var countEl = memberCount > 1
        ? '<div style="position:absolute;top:-8px;right:-9px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;'
          + 'background:#fff;border:2px solid ' + safeColor(partner.color) + ';color:' + safeColor(partner.color) + ';font-family:' + PARTNER_FONT
          + ';font-size:10px;font-weight:700;line-height:14px;text-align:center;pointer-events:none;">' + memberCount + '</div>'
        : '';
      var shownName = memberCount > 1 ? partner.name + ' 외 ' + (memberCount - 1) + '곳' : partner.name;

      // 배지만 탭 대상으로 둔다(pointer-events:auto). 이름·바깥 박스는 아래에서 none.
      var badgeEl = '<div style="width:' + badge + 'px;height:' + badge + 'px;border-radius:'
        + Math.round(badge * 0.32) + 'px;background:' + safeColor(partner.color)
        + ';box-shadow:0 1px 4px rgba(0,0,0,0.28),0 0 0 2px #fff;pointer-events:auto;position:relative;'
        + 'display:flex;align-items:center;justify-content:center;">'
        + '<span style="width:' + glyph + 'px;height:' + glyph + 'px;display:block;">' + iconSVG + '</span>' + countEl + '</div>';

      // 상호명은 알약 배경 없이 흰 후광(text-shadow)만 둘러 지도 위에서 읽히게 한다.
      var nameEl = '<div style="margin-top:3px;white-space:nowrap;font-family:' + PARTNER_FONT
        + ';font-size:' + nameSize + 'px;font-weight:' + nameWeight + ';color:' + nameColor
        + ';letter-spacing:-0.2px;text-shadow:0 0 3px #fff,0 0 2px #fff,0 1px 1px rgba(255,255,255,0.9);">'
        + escapeHTML(shownName) + '</div>';

      return '<div style="display:flex;flex-direction:column;align-items:center;width:100%;pointer-events:none;">'
        + badgeEl + nameEl + '</div>';
    }

    function removePartnerOverlays() {
      partnerMarkers.forEach(function(marker) { marker.setMap(null); });
      partnerMarkers = [];
      partnerMarkerById = {};
    }

    // 업체 id → { marker, partner }. 선택이 바뀔 때 전체(약 120개)를 다시 만들지 않고 바뀐 두 개만 고친다.
    // 같은 건물로 묶인 업체(partner.memberIds)는 모두 대표 핀 하나의 항목을 가리킨다.
    var partnerMarkerById = {};
    // 상호명이 길어도 가운데 정렬이 유지되도록 넉넉한 고정 너비를 두고, 좌표에는 배지의 중심이 오도록 앵커를 잡는다.
    var PARTNER_BOX_W = 140;
    var PARTNER_PAD_TOP = 3;
    var PARTNER_GAP = 3;

    function partnerIcon(partner, selected) {
      var badge = selected ? ${PARTNER_BADGE_SIZE_SELECTED_PX} : ${PARTNER_BADGE_SIZE_PX};
      var nameLine = (selected ? 12 : 11) + 6;
      var boxH = PARTNER_PAD_TOP + badge + PARTNER_GAP + nameLine;
      return {
        // 고른 업체 핀은 길찾기 중에도 흐리게 하지 않는다.
        content: '<div class="' + (selected ? '' : 'hk-pin') + '" style="width:' + PARTNER_BOX_W + 'px;padding-top:' + PARTNER_PAD_TOP + 'px;pointer-events:none;">'
          + partnerLabelHTML(partner, selected) + '</div>',
        size: new naver.maps.Size(PARTNER_BOX_W, boxH),
        anchor: new naver.maps.Point(PARTNER_BOX_W / 2, PARTNER_PAD_TOP + badge / 2),
      };
    }

    function setPartnerMarkerSelected(id, selected) {
      var entry = id === null ? null : partnerMarkerById[id];
      if (!entry) return;
      entry.marker.setIcon(partnerIcon(entry.partner, selected));
      entry.marker.setZIndex(selected ? 200 : 100);
    }

    // 선택한 업체만 바꾼다. 예전 선택과 새 선택 마커 두 개의 아이콘만 다시 그린다.
    function changeSelectedPartner(nextId) {
      var prevId = selectedPartnerId;
      selectedPartnerId = nextId;
      if (prevId === nextId) return;
      setPartnerMarkerSelected(prevId, false);
      setPartnerMarkerSelected(nextId, true);
    }

    // 화면상 partner 배지 중심과 PARTNER_OVERLAP_CYCLE_PX 이내인 업체들을,
    // currentPartners 순서 그대로 모아 돌려준다(자기 자신 포함, 최소 1개).
    function partnerOverlapCluster(partner) {
      var projection = map.getProjection();
      if (!projection) return [partner];
      var origin = projection.fromCoordToOffset(
        new naver.maps.LatLng(partner.lat, partner.lng)
      );
      return currentPartners.filter(function(p) {
        var pt = projection.fromCoordToOffset(new naver.maps.LatLng(p.lat, p.lng));
        var dx = pt.x - origin.x;
        var dy = pt.y - origin.y;
        return Math.sqrt(dx * dx + dy * dy) <= ${PARTNER_OVERLAP_CYCLE_PX};
      });
    }

    function selectPartner(id) {
      if (pickerActive) return;
      lastMarkerClickAt = new Date().getTime();

      var clicked = currentPartners.filter(function(p) { return p.id === id; })[0];
      var nextId = id;

      if (clicked) {
        var cluster = partnerOverlapCluster(clicked);
        if (cluster.length > 1) {
          var key = cluster.map(function(p) { return p.id; }).sort().join('|');
          if (overlapCycle.key === key) {
            // 같은 겹침 조합을 다시 눌렀다 — 다음 업체로 넘어간다.
            overlapCycle.index = (overlapCycle.index + 1) % overlapCycle.order.length;
          } else {
            // 새 겹침 조합 — 지금 실제로 위에서 눌린 업체부터 순회를 시작한다.
            overlapCycle.key = key;
            overlapCycle.order = cluster;
            overlapCycle.index = cluster.indexOf(clicked);
          }
          nextId = overlapCycle.order[overlapCycle.index].id;
        } else {
          overlapCycle.key = null;
        }
      }

      changeSelectedPartner(nextId);
      var picked = currentPartners.filter(function(p) { return p.id === nextId; })[0];
      post({ type: 'partnerTap', id: nextId, groupIds: picked && picked.memberIds ? picked.memberIds : undefined });
    }

    // 업체 목록이 바뀔 때만(setPartners) 전부 다시 만든다. 선택만 바뀔 때는 changeSelectedPartner.
    function renderPartners() {
      removePartnerOverlays();
      currentPartners.forEach(function(partner) {
        var members = partner.memberIds || [partner.id];
        var selected = members.indexOf(selectedPartnerId) !== -1;
        var marker = new naver.maps.Marker({
          position: new naver.maps.LatLng(partner.lat, partner.lng),
          map: map,
          zIndex: selected ? 200 : 100,
          icon: partnerIcon(partner, selected),
        });
        naver.maps.Event.addListener(marker, 'click', function() {
          if (!pickerActive) focusOn(partner.lat, partner.lng);
          selectPartner(partner.id);
        });
        tapOnlyBadge(marker);
        partnerMarkers.push(marker);
        var entry = { marker: marker, partner: partner };
        members.forEach(function(memberId) { partnerMarkerById[memberId] = entry; });
      });
    }
`

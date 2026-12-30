/**
 * 정보 제보(제휴) 핀의 "○○관 근처" 표시 거리 상한(건물 중심 기준). 제휴 업체는 대개 캠퍼스 밖이라
 * 이보다 멀면 건물명을 붙이지 않는다.
 */
const PARTNER_LABEL_MAX_METERS = 80
/**
 * 제보 위치를 건물로 묶는 거리 상한(건물 중심 기준). 제보는 서버가 건물·층 단위로만 받아 건물이 꼭 필요하다.
 * 운동장·광장처럼 건물 사이 빈 곳의 행사도 많아 제휴보다 넉넉히 두되, 캠퍼스 밖까지 엉뚱한 건물로
 * 묶이지는 않게 한다. 넘으면 작성창이 "건물 가까이로 옮겨 주세요"를 안내한다.
 */
export const REPORT_BUILDING_MAX_METERS = 200

/** 여러 기능이 같이 쓰는 상태와 도우미: 손가락 조작 시 눌러 보기 멈추기, 겹친 마커 순회 상태, 탭 영역(`hitHalo`·`tapOnlyBadge`),
 * 건물·편의시설·제보 마커 목록, 롱프레스·위치 선택 상태, `safeColor`·`escapeHTML`·`post`·`distanceMeters`. */
export const sharedScript = /* js */ `
    // 사용자가 지도를 끌기 시작하거나 휠·두 손가락으로 확대·축소하면 남은 '들어가기'를 멈춘다.
    // 휠·핀치는 dragstart 가 안 나서, 예전엔 늦게 끝난 확대가 사용자가 고른 배율을 19로 되돌렸다.
    naver.maps.Event.addListener(map, 'dragstart', cancelFocus);
    (function(el) {
      var opts = { capture: true, passive: true };
      el.addEventListener('wheel', cancelFocus, opts);
      el.addEventListener('touchstart', function(e) { if (e.touches && e.touches.length > 1) cancelFocus(); }, opts);
      el.addEventListener('gesturestart', cancelFocus, opts); // iOS 웹킷 핀치
    })(map.getElement());
    // 화면에서 겹친 마커를 같은 자리 반복 탭으로 순회하기 위한 상태.
    // key: 겹친 업체 id들을 정렬해 이어붙인 값(겹친 조합이 바뀌었는지 판별용).
    // order: 그 조합의 고정 순서(currentPartners 순서). index: 지금 몇 번째인지.
    // selectPartner() 참고.
    var overlapCycle = { key: null, order: [], index: 0 };

    // 마커 아이콘 상자(이름표까지 담은 150px 안팎)는 pointer-events:none 인데, 네이버가 그 바깥에 씌우는 감싸개 div 는
    // 상자 크기 그대로 탭을 받았다. 핀이 가까이 모이면 보이는 배지를 눌러도 옆 마커의 빈 감싸개가 탭을 가로채 아무 일도
    // 안 일어났다(제휴 경영대학 15단계에서 17개 중 13개가 안 눌림, 10-07). 감싸개도 탭을 통과시키고 배지(pointer-events:auto)만
    // 받게 한다 — 배지에서 시작한 클릭은 감싸개로 그대로 올라가(버블링) 네이버의 click 은 계속 온다.
    // 배지 둘레의 보이지 않는 터치 영역. 배지(26~30px)만 눌리면 조금만 빗나가도 아래 지도 탭 → 근처 건물이 골라졌다(10-09 요청).
    // 배지 바깥으로 pad 만큼 넓혀 손가락 크기(약 46px)를 맞춘다. 배지 요소가 position:relative 여야 한다.
    function hitHalo(pad) {
      return '<div style="position:absolute;left:-' + pad + 'px;top:-' + pad + 'px;right:-' + pad + 'px;bottom:-' + pad + 'px;'
        + 'border-radius:50%;pointer-events:auto;"></div>';
    }

    function tapOnlyBadge(marker) {
      var apply = function() {
        var el = marker.getElement && marker.getElement();
        if (el && el.style) el.style.pointerEvents = 'none';
        return !!el;
      };
      if (!apply()) requestAnimationFrame(apply);
    }

    var buildingMarkers = [];
    var selectedBuildingName = null;
    // 건물 버튼으로 27개를 모두 켰는지. 꺼져 있어도 건물을 탭하면 그 건물
    // 하나만 핀으로 뜬다. 탭했는데 아무 표시가 없으면 눌린 줄을 알 수 없다.
    var buildingsAllOn = false;

    var facilityMarkers = [];
    var reportMarkers = [];
    var reportItems = [];
    // 핀 편집 화면의 번호 마커(선택한 핀은 앱이 지도 가운데에 그린다).
    var editorPinMarkers = [];
    // 눌러서 고른 핀 { id, pin }. 이 핀에만 소제목을 보여 준다.
    var selectedReportPin = null;

    // 제보 작성용 롱프레스 상태. 누른 지점을 들고 있다가 시간이 차면 올려보낸다.
    var pressTimer = null;
    var pressStart = null;
    var lastLongPressAt = 0;

    // 제보 위치 선택 모드(지도를 움직여 화면 중앙에 고정된 지점을 고르는 방식).
    // 켜져 있는 동안은 건물·제휴·제보 탭과 롱프레스를 모두 무시해, 그 아래
    // 배너들이 선택 UI 위로 열리지 않게 한다.
    var pickerActive = false;
    // 무엇 때문에 고르는지('report' | 'partner'). 근처 건물을 얼마나 멀리까지 찾을지가 다르다.
    var pickerPurpose = 'report';

    function postPickerCenter() {
      var center = map.getCenter();
      var lat = center.lat();
      var lng = center.lng();
      var nearby = nearestBuilding(
        lat,
        lng,
        pickerPurpose === 'partner' ? ${PARTNER_LABEL_MAX_METERS} : ${REPORT_BUILDING_MAX_METERS}
      );
      post({ type: 'pickerCenter', lat: lat, lng: lng, buildingName: nearby ? nearby.name : null });
    }

    // 마커 HTML 의 style 속성에 들어가는 색. 문자열을 그대로 이어 붙이면 따옴표로 속성을 끊고 태그를
    // 넣을 수 있어, #rgb / #rrggbb / #rrggbbaa 형식만 통과시킨다.
    function safeColor(value, fallback) {
      return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : (fallback || '#888888');
    }

    function escapeHTML(value) {
      return String(value).replace(/[&<>"']/g, function(ch) {
        if (ch === '&') return '&amp;';
        if (ch === '<') return '&lt;';
        if (ch === '>') return '&gt;';
        if (ch === '"') return '&quot;';
        return '&#39;';
      });
    }

    function post(msg) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      }
    }

    function makeRouteMarkerHTML(color, label) {
      return '<div style="width:32px;height:32px;border-radius:50%;background:' + color + ';border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><span style="color:#fff;font-size:9px;font-weight:700;">' + label + '</span></div>';
    }

    function distanceMeters(lat1, lng1, lat2, lng2) {
      var R = 6371000;
      var rad = Math.PI / 180;
      var dLat = (lat2 - lat1) * rad;
      var dLng = (lng2 - lng1) * rad;
      var a = Math.pow(Math.sin(dLat / 2), 2)
        + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.pow(Math.sin(dLng / 2), 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
`

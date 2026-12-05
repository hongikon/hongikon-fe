import { REPORT_LONG_PRESS_MOVE_TOLERANCE_PX, REPORT_LONG_PRESS_MS } from '../../../constants/report'
import { REPORT_BUILDING_MAX_METERS } from './shared'

/** 제보 작성 롱프레스, 지도를 끄는 동안 검색바·배너 숨기기(`mapDragStart`/`mapDragEnd`), 위치 선택 중 중앙 좌표 보내기. */
export const gesturesScript = /* js */ `
    // ── 제보 작성 롱프레스 ──────────────────────────────────
    // 지도를 길게 누르면 그 자리에 제보를 남길 수 있게 네이티브에 알린다.
    // 건물 탭과 달리 좌표를 건물로 스냅하지 않는다. 푸드트럭·부스처럼 건물
    // 밖에서 벌어지는 일이 많아, 누른 자리 자체가 정보이기 때문이다.
    // 근처 건물은 스냅이 아니라 후보로만 함께 올려보낸다.
    function cancelLongPress() {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      pressStart = null;
    }

    naver.maps.Event.addListener(map, 'mousedown', function(e) {
      if (pickerActive) return;
      if (!e || !e.coord) return;
      cancelLongPress();
      pressStart = {
        x: e.point ? e.point.x : 0,
        y: e.point ? e.point.y : 0,
        lat: e.coord.lat(),
        lng: e.coord.lng(),
      };
      pressTimer = setTimeout(function() {
        pressTimer = null;
        var start = pressStart;
        pressStart = null;
        if (!start) return;
        lastLongPressAt = new Date().getTime();
        var nearby = nearestBuilding(start.lat, start.lng, ${REPORT_BUILDING_MAX_METERS});
        post({
          type: 'reportLongPress',
          lat: start.lat,
          lng: start.lng,
          buildingName: nearby ? nearby.name : null,
        });
      }, ${REPORT_LONG_PRESS_MS});
    });

    // 지도를 끌어 옮기려던 동작이 제보 작성으로 오인되지 않게 한다.
    naver.maps.Event.addListener(map, 'mousemove', function(e) {
      if (!pressStart || !e || !e.point) return;
      var dx = e.point.x - pressStart.x;
      var dy = e.point.y - pressStart.y;
      if (Math.sqrt(dx * dx + dy * dy) > ${REPORT_LONG_PRESS_MOVE_TOLERANCE_PX}) {
        cancelLongPress();
      }
    });

    naver.maps.Event.addListener(map, 'mouseup', cancelLongPress);
    naver.maps.Event.addListener(map, 'dragstart', cancelLongPress);
    naver.maps.Event.addListener(map, 'zoom_changed', cancelLongPress);

    // 검색바·하단 배너 뜨고 사라지는 모션(네이버·카카오맵 스타일)을 위해, 실제
    // 손가락으로 끄는 동안만 네이티브에 알린다(프로그램으로 카메라를 옮길 때는
    // dragstart 가 안 나서 안 걸린다). 위치 선택 모드는 중앙 핀 고정이 핵심이라 제외한다.
    naver.maps.Event.addListener(map, 'dragstart', function() {
      if (pickerActive) return;
      post({ type: 'mapDragStart' });
      // 저작권 로고·"© NAVER Corp." 표기는 API 약관상 항상 떠 있어야 해서 그대로 두고,
      // 축척막대만 검색바·배너와 같이 잠깐 치운다.
      map.setOptions({ scaleControl: false });
    });

    // 지도가 멈출 때마다(드래그·줌 끝, 관성 스크롤 포함) 배너를 되돌리고,
    // 위치 선택 모드면 화면 중앙 좌표도 함께 올려보낸다.
    naver.maps.Event.addListener(map, 'idle', function() {
      post({ type: 'mapDragEnd' });
      map.setOptions({ scaleControl: true });
      if (pickerActive) postPickerCenter();
    });
`

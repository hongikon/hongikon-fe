import { CAMPUS_CENTER, DEFAULT_ZOOM } from '../../../constants/map'

/** 지도 페이지 시작: 네이버 인증 실패 알림(`mapAuthFailure`)과 지도(`map`) 만들기. */
export const pageSetupScript = /* js */ `
    /**
     * 네이버가 인증 실패를 알리는 유일한 창구다.
     * maps.js 는 키가 틀려도, 아예 없어도 200 으로 내려오므로 이 콜백이 없으면
     * 지도가 빈 화면으로 남고 원인을 알 방법이 없다.
     * Map 을 만들기 전에 정의해야 호출된다. (post 는 함수 선언이라 호이스팅된다)
     */
    window.navermap_authFailure = function () {
      post({ type: 'mapAuthFailure' });
    };

    var container = document.getElementById('map');
    var map = new naver.maps.Map(container, {
      center: new naver.maps.LatLng(${CAMPUS_CENTER.lat}, ${CAMPUS_CENTER.lng}),
      zoom: ${DEFAULT_ZOOM},
      scaleControl: true,
    });
`

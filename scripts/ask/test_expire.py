"""expire.py(지난 일정 지우기) 검사. 실행: python3 -I -m unittest discover -s scripts/ask -p 'test_*.py'"""
import datetime, os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import expire  # noqa: E402

NOW = datetime.date(2026, 11, 20)


class ExpireTest(unittest.TestCase):

    def test_지난_일정_줄은_빼고_다가올_일정은_남긴다(self):
        self.assertTrue(expire.expired('2. 접수기간 : 2025년 12월 29일(월) ~ 2026년 1월 09일(금) 오후 15시까지', NOW))
        self.assertTrue(expire.expired('2. 평가 기간 : 2026. 10. 6.(화) 9:00 ~ 10. 26.(월) 17:00 (3주간)', NOW))
        self.assertFalse(expire.expired('3. 신청기간: 2026. 12. 14.(토) ~ 2026. 12. 22.(일)', NOW))
        # 끝 날짜가 해를 넘기면 다음 해로 본다
        self.assertFalse(expire.expired('신청 기간: 2026. 11. 2. ~ 1. 15.', NOW))

    def test_기록_날짜_자격_조건_예시_날짜_없는_줄은_남긴다(self):
        self.assertFalse(expire.expired('8차 회의록(공개일자 : 2026.02.19, 회의일자 2026.02.19)', NOW))
        self.assertFalse(expire.expired('라. 2025.3.1.~접수마감일 동안 아래의 창업 관련 활동을 한 학생', NOW))
        self.assertFalse(expire.expired('가입 기간 : 입국일로부터 6개월 ~ 출국일까지 예) 입국일자 가입기간 2021.3.1. → 2021.9.1. ~ 출국일', NOW))
        self.assertFalse(expire.expired('일반휴학은 1학기는 2월, 2학기는 8월 등록금 납부 기간에 신청해요', NOW))

    def test_괄호_속_지난_학기_예시만_빼고_일반_규칙은_남긴다(self):
        p = expire.prune_parens
        self.assertEqual(p('1학기 신청기간(1~2월 소정기간 내, 2026-1학기는 1.21~2.3)에는', NOW), '1학기 신청기간(1~2월 소정기간 내)에는')
        self.assertEqual(p('결과가 나와요(2026-2학기는 7.7~7.13 신청, 8.5 발표, 2026-2학기 복수전공 신청 안내 기준). 같은', NOW), '결과가 나와요. 같은')
        self.assertEqual(p('신청 시기: 2학기 11월 중순~1월 중순(2026년 2월 졸업 대상은 2025. 11. 17.~2026. 1. 16.) (해당학기 공지 확인)', NOW),
                         '신청 시기: 2학기 11월 중순~1월 중순 (해당학기 공지 확인)')
        self.assertEqual(p('충전되고(운영진 확인 2026-11-01), 다 쓰면', NOW), '충전되고(운영진 확인 2026-11-01), 다 쓰면')
        self.assertEqual(p('신청해요(2026-2학기는 12.1~12.5 신청)', NOW), '신청해요(2026-2학기는 12.1~12.5 신청)')

    def test_흐름에_적용하면_지운_줄을_돌려주고_안내_끝에_한_줄을_붙인다(self):
        flows = [{'id': 'x', 'nodes': {'start': {'kind': 'answer', 'text': '요약',
                                                 'sections': [{'title': '일정', 'items': ['신청기간: 2026. 3. 14. ~ 2026. 3. 22.', '자격: 2학년 이상']}]}}},
                 {'id': 'tuition-committee', 'nodes': {'start': {'kind': 'answer', 'text': '요약',
                                                                 'sections': [{'items': ['접수: 2026. 3. 1.']}]}}}]
        removed = expire.apply(flows, NOW)
        self.assertEqual([r['id'] for r in removed], ['x/start'])
        node = flows[0]['nodes']['start']
        self.assertEqual(node['sections'][0]['items'], ['자격: 2학년 이상'])
        self.assertEqual(node['sections'][-1]['items'], [expire.NOTE])
        # 운영진 고정(KEEP) 안내는 그대로
        self.assertEqual(flows[1]['nodes']['start']['sections'][0]['items'], ['접수: 2026. 3. 1.'])


if __name__ == '__main__':
    unittest.main()

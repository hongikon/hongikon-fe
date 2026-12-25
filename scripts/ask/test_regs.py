"""python -m unittest discover -s scripts/ask -p test_regs.py"""
import json
import unittest

import regs


class AddendaTest(unittest.TestCase):
    def setUp(self):
        with open(regs.OUT, encoding='utf-8') as f:
            self.pages = json.load(f)['pages']
        self.original = {p['key']: p['text'] for p in self.pages}
        for page in self.pages:
            page['text'] = page['text'].split('\n[관련 부칙 · ')[0]

    def test_rebuild_from_source_pages(self):
        regs.attach_addenda(self.pages)
        text = {p['key']: p['text'] for p in self.pages}
        self.assertEqual(self.original, text)
        for key in ('reg-designed-ch02', 'reg-campus-auto-ch03'):
            self.assertIn('학생설계전공 운영 규정 제8조 제1항', text[key])
            self.assertIn('제8조 제1항의 규정은 2028년 3월 1일부터 시행한다', text[key])
        for year in (2016, 2019, 2022):
            self.assertIn(f'{year}학년도 신입생부터 적용한다', text['reg-convergence-ch02'])
        self.assertIn('2014학년도 1학기에 도우미', text['reg-disability-ch03'])
        self.assertIn('과학기술대학 명칭변경은 2026년 3월 1일', text['reg-sw-cert-ch01'])
        self.assertNotIn('[관련 부칙', text['reg-hakchik-ch08'])

    def test_missing_exception_stops_export(self):
        for page in self.pages:
            if page['key'] == 'reg-designed-add01':
                page['text'] = page['text'].split('다만,')[0]
        with self.assertRaisesRegex(SystemExit, '제8조 제1항'):
            regs.attach_addenda(self.pages)

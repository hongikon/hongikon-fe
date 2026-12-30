"""133학군단 안내와 대학로·화성캠퍼스 오시는 길 → data/rag-rotc.json (RAG 색인용 원문, 12-26 점검에서 빠진 학교 정보 보충).

- 133학군단(rotc133.hongik.ac.kr): 학군단 소개·후보생 생활·후보생 혜택·지원 안내·학사사관·가산복무 지원금·자주 묻는 질문처럼 계속 쓰는 안내만 받는다.
  모집 공고 글(공지사항 게시판)은 날짜가 지나면 틀려져 받지 않고, 조직도(군인 실명)는 개인 정보라 받지 않는다.
- 대학로·화성캠퍼스 오시는 길(www.hongik.ac.kr/kr/introduction/directions-*.do): 서울·세종은 이미 있고 이 둘만 수집 규칙에서 빠져 있었다.
- 이메일은 지우고, 학번 꼴이 든 줄은 뺀다. 실행: python3 -I scripts/ask/rotc.py
  결과가 바뀌면 BE tools/embed-server/build_index.py 로 색인을 다시 만든다(README 'RAG 색인용 원문').
"""
import json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import extract  # noqa: E402

CACHE = os.path.join(HERE, 'cache', 'rotc')
OUT = os.path.join(HERE, 'data', 'rag-rotc.json')
UA = 'Mozilla/5.0 (compatible; hongikon-ask-crawler; +https://hongikon.com)'
DELAY = 1.0
ROTC = 'https://rotc133.hongik.ac.kr/rotc133/{}.do'
PAGES = [  # (키, 소속 이름, 주소)
    *[(f'rotc133_{n}', '133학군단', ROTC.format(n)) for n in
      ('0101', '0102', '0104', '0201', '0202', '0203', '0301', '0302', '0303', '0403')],
    ('campus_daehakro', '대학로캠퍼스', 'https://www.hongik.ac.kr/kr/introduction/directions-daehakro.do'),
    ('campus_hwaseong', '화성캠퍼스', 'https://www.hongik.ac.kr/kr/introduction/directions-hwaseong.do'),
]
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(\.[\w-]+)+')
STUDENT_ID = re.compile(r'\b[A-Z]\d{6,7}\b')
# 대학로 쪽은 주소 줄이 본문 영역(cms-content) 밖에 있어서 따로 집는다.
ADDRESS = re.compile(r'\d{5}\s+서울특별시\s+[^<>\n]{3,40}')
NOISE = ('공유', 'URL 복사', '홈페이지', '지도 건너뛰기', '카카오 공유하기', '페이스북 공유하기', '팝업 닫기', '공유팝업 열기')


def fetch(url):
    time.sleep(DELAY)
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    return urllib.request.urlopen(req, timeout=20).read().decode('utf-8', errors='ignore')


def lines_of(page):
    out = []
    for s in page['sections']:
        for text in [s['title']] + s['items'] + [' | '.join(c for c in row if c) for row in s.get('table') or []]:
            text = EMAIL.sub('', re.sub(r'\s+', ' ', text or '')).strip()
            if text and '{{' not in text and text not in NOISE and not STUDENT_ID.search(text):
                out.append(text)
    return out


def main():
    os.makedirs(CACHE, exist_ok=True)
    pages = []
    for key, dept, url in PAGES:
        try:
            body = fetch(url)
        except Exception as e:  # noqa: BLE001
            print(f'{key}: 실패 {e}', file=sys.stderr)
            continue
        file = os.path.join(CACHE, key + '.html')
        open(file, 'w', encoding='utf-8').write(body)
        page = extract.extract(file, {'id': 'cms-content'})
        title = re.sub(r'\s+', ' ', page['title']).strip()
        lines = lines_of(page)
        if key.startswith('campus_'):
            addr = ADDRESS.search(re.sub(r'<[^>]+>', ' ', body))
            if addr:
                lines.insert(0, re.sub(r'\s+', ' ', addr.group(0)).strip())
        text = '\n'.join(dict.fromkeys(lines))
        if len(text) < 60:
            print(f'{key}: 내용이 거의 없어 뺀다({len(text)}자)', file=sys.stderr)
            continue
        pages.append({'key': key, 'dept': dept, 'url': url, 'title': title, 'text': text})
        print(f'{key}: {title} {len(text)}자', flush=True)
    json.dump({'crawledAt': time.strftime('%Y-%m-%d'), 'pages': pages}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'완료: {len(pages)}쪽, {sum(len(p["text"]) for p in pages)}자 → {OUT}')


if __name__ == '__main__':
    main()

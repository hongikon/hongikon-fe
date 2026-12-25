"""학교 홈페이지 규정집의 학칙·학사내규와 학생·장학·학사행정 규정 전문 → data/rag-regs.json (RAG 색인용 원문, 11-06 운영진 요청, 12-25 학생 규정 추가).

- 대상: 규정집 › 제2편 학칙 › 제1장 홍익대학교 › 1) 학칙(srCategoryId=109)·2) 학사내규(110), 제5편 학생 및 장학행정(학생준수·징계·장학금·기숙사(서울)·동아리·장애학생 지원 등)과
  제4편 제2장 학사행정 중 학생이 신청하는 전공·과정 규정(REGS). 본문이 HTML(div.fr-view)로 실려 있다.
- 장(章)이 없는 규정은 조문 줄 단위로 PART_CHARS 안팎씩 나눠 쪽을 만든다. 본문 뒤 '파일다운로드·담당부서·사이트 하단 메뉴'는 잘라낸다.
- 장(章)마다 한 쪽. 쪽 글 첫 줄은 '홍익대학교 학칙 제5장 전과(개정 …)' — 색인이 문단마다 첫 줄을 붙이므로 어느 규정 몇 장인지 남는다.
- 부칙(시행일·경과조치)은 개정마다 붙어 길어서 규정마다 '부칙' 쪽으로 모으고 PART_CHARS 로 나눈다.
- 규정 원문에는 개인 정보가 없다(조문·개정일만). 별표·서식은 PDF 첨부라 옮기지 않는다.
- 실행: python3 -I scripts/ask/regs.py [--offline]  (--offline: cache/regs/ 에 받아 둔 HTML 로만)
  결과가 바뀌면 BE tools/embed-server/build_index.py 로 색인을 다시 만든다(README 'RAG 색인용 원문').
"""
import html, json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache', 'regs')
OUT = os.path.join(HERE, 'data', 'rag-regs.json')
BOOK = 'https://www.hongik.ac.kr/kr/introduction/regulations-book.do?mode=list&srCategoryId={}'
REGS = [  # (키, 규정 이름, 규정집 분류 번호)
    ('hakchik', '학칙', 109),
    ('naegyu', '학사내규', 110),
    # 제5편 학생 및 장학행정 — 서울 학부생이 쓰는 것만(세종 기숙사·대학원 장학금·외국인 유학생 관리는 뺀다)
    ('conduct', '학생준수 규정', 190),
    ('safety', '학생활동 안전관리 시행세칙', 203),
    ('discipline', '학생 포상과 징계에 관한 규정', 191),
    ('scholarship', '장학금 지급 규정', 192),
    ('loan', '대여 장학금 지급 규정', 193),
    ('dorm', '기숙사 규정(서울캠퍼스)', 194),
    ('club', '동아리 등록 및 운영규정', 197),
    ('exchange', '외국대학과의 학점교류 및 학생 국제 활동에 관한 시행세칙', 199),
    ('disability', '장애학생 지원에 관한 규정', 200),
    ('service', '사회봉사활동 규정', 201),
    ('minority', '소수집단학생 지원에 관한 규정', 794),
    ('welfare', '학생복지위원회 규정', 209),
    # 제4편 제2장 학사행정 — 학생이 직접 신청하는 전공·과정
    ('campus-auto', '캠퍼스자율전공 운영에 관한 규정', 175),
    ('convergence', '융합전공 운영에 관한 내규', 176),
    ('masters-link', '학·석사 연계과정 운영 규정', 178),
    ('sw-cert', 'SW.데이터활용역량인증 운영 규정', 179),
    ('intensive', '집중이수제 운영 규정', 180),
    ('micro', '미세전공 운영 규정', 181),
    ('designed', '학생설계전공 운영 규정', 744),
]
DEPT = '규정집'
PART_CHARS = 5000

CHAPTER = re.compile(r'^제\s*(\d+)\s*장\s*(.*)$')
ADDENDA = re.compile(r'^부\s*칙')


def fetch(key, cat, offline):
    path = os.path.join(CACHE, f'{key}.html')
    if not offline:
        req = urllib.request.Request(BOOK.format(cat), headers={'User-Agent': 'hongikon-ask-crawler'})
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode('utf-8', 'replace')
        os.makedirs(CACHE, exist_ok=True)
        open(path, 'w', encoding='utf-8').write(raw)
        time.sleep(0.3)
    return open(path, encoding='utf-8').read()


def text_lines(raw):
    box = raw[raw.find('b-regulation-con-box'):]
    head = html.unescape(re.sub(r'<[^>]+>', ' ', box[:box.find('fr-view')]))
    dates = re.findall(r'(제정|개정)\s+([0-9]{4}\.[0-9]{2}\.[0-9]{2})', head)
    i = box.find('fr-view')
    if i < 0:
        raise SystemExit('규정 본문(fr-view)을 못 찾았다 — 학교 페이지 구조가 바뀌었는지 확인')
    t = box[i:]
    t = re.sub(r'<script.*?</script>', '', t, flags=re.S)
    t = re.sub(r'<(br|/p|/div|/li|/tr|/h\d)[^>]*>', '\n', t)
    t = re.sub(r'<(td|th)[^>]*>', ' ', t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t)).replace('\xa0', ' ')
    lines = [re.sub(r'[ \t]+', ' ', x).strip() for x in t.split('\n')]
    lines = [x for x in lines if x]
    # 본문 뒤에는 첨부 안내·담당부서·사이트 하단 메뉴가 이어진다 — 색인에 섞이지 않게 거기서 자른다.
    for i, x in enumerate(lines):
        if x in ('파일다운로드', '담당부서', '개인정보처리방침'):
            lines = lines[:i]
            break
    return dict(dates), lines


def split_plain(key, name, url, stamp, lines):
    """장(章)이 없는 규정(제1조부터 조문만) — 줄 단위로 PART_CHARS 안팎씩 나눠 쪽을 만든다."""
    parts, buf = [], []
    for line in lines:
        if buf and sum(len(x) + 1 for x in buf) + len(line) > PART_CHARS:
            parts.append(buf)
            buf = []
        buf.append(line)
    if buf:
        parts.append(buf)
    pages = []
    for n, part in enumerate(parts, 1):
        title = name if len(parts) == 1 else f'{name} {n}/{len(parts)}'
        head = f'홍익대학교 {title}' + (f' ({stamp})' if stamp else '')
        pages.append({'key': f'reg-{key}-p{n:02d}', 'dept': DEPT, 'url': url, 'title': title,
                      'text': head + '\n' + '\n'.join(part)})
    return pages


def split(key, name, cat, raw):
    dates, lines = text_lines(raw)
    if not lines:
        raise SystemExit(f'{name}: 본문이 비었다 — 페이지를 확인')
    lines[0] = lines[0].replace('fr-view">', '').strip()
    # 학칙·학사내규는 첫 줄이 '홍익대학교 학칙' 같은 이름이다. 제5편 등은 첫 줄이 이미 '제1장 총칙'·'제1조(목적)' 라 그대로 본문이다.
    first = lines[0].replace(' ', '')
    titled = first.startswith(f'홍익대학교{name}'.replace(' ', '')) or first == name.replace(' ', '')
    if key in ('hakchik', 'naegyu') and not titled:
        raise SystemExit(f'{name}: 첫 줄이 "홍익대학교 {name}" 가 아니다 — 페이지를 확인 ({lines[:1]})')
    stamp = ' · '.join(f'{k} {v}' for k, v in dates.items())
    url = BOOK.format(cat)
    chapters, cur = [], None
    for line in (lines[1:] if titled else lines):
        m = CHAPTER.match(line)
        if m and (cur is None or cur['kind'] == 'ch'):
            cur = {'kind': 'ch', 'no': int(m.group(1)), 'name': m.group(2).strip(), 'body': []}
            chapters.append(cur)
            continue
        if ADDENDA.match(line) and len(line) < 40:
            if cur is None or cur['kind'] != 'add':
                cur = {'kind': 'add', 'body': []}
                chapters.append(cur)
            cur['body'].append(line)
            continue
        if cur is None or line.startswith('* 별표 및 서식은'):
            continue
        cur['body'].append(line)
    if not any(c['kind'] == 'ch' for c in chapters):
        return split_plain(key, name, url, stamp, [x for x in (lines[1:] if titled else lines)
                                                   if not x.startswith('* 별표 및 서식은')])
    pages = []
    for c in chapters:
        if c['kind'] == 'ch':
            title = f"{name} 제{c['no']}장 {c['name']}"
            head = f'홍익대학교 {title}' + (f' ({stamp})' if stamp else '')
            pages.append({'key': f"reg-{key}-ch{c['no']:02d}", 'dept': DEPT, 'url': url, 'title': title,
                          'text': head + '\n' + '\n'.join(c['body'])})
        else:
            parts, buf = [], []
            for line in c['body']:
                if buf and sum(len(x) + 1 for x in buf) + len(line) > PART_CHARS:
                    parts.append(buf)
                    buf = []
                buf.append(line)
            if buf:
                parts.append(buf)
            for n, part in enumerate(parts, 1):
                title = f'{name} 부칙(시행일·경과조치) {n}/{len(parts)}'
                pages.append({'key': f'reg-{key}-add{n:02d}', 'dept': DEPT, 'url': url, 'title': title,
                              'text': f'홍익대학교 {title}\n' + '\n'.join(part)})
    nos = [c['no'] for c in chapters if c['kind'] == 'ch']
    # 학칙·학사내규는 장이 빠짐없이 이어져야 한다(파싱이 어긋나면 바로 알려 준다). 다른 규정은 개정으로 장이 삭제돼 건너뛸 수 있다(기숙사 규정 제4장).
    if key in ('hakchik', 'naegyu'):
        if nos != list(range(1, len(nos) + 1)):
            raise SystemExit(f'{name}: 장 번호가 1부터 이어지지 않는다 {nos}')
    elif nos != sorted(set(nos)):
        raise SystemExit(f'{name}: 장 번호가 늘어나는 순서가 아니다 {nos}')
    return pages


def attach_addenda(pages):
    """장 전체가 답변 근거로 쓰이므로, 적용 범위를 바꾸는 부칙을 출처와 함께 덧붙인다."""
    by_key = {p['key']: p for p in pages}
    # 같은 조 번호라도 규정마다 의미가 다르다. 검토한 조문과 개정 회차만 연결한다.
    # (부칙 출처, 조문, 대상 장, 예상 회차 수)
    links = [
        ('designed', '제8조 제1항', ['designed-ch02', 'campus-auto-ch03'], 1),
        ('convergence', '제9조', ['convergence-ch02'], 3),
        ('disability', '제12조', ['disability-ch03'], 1),
        ('sw-cert', '제3조', ['sw-cert-ch01'], 1),
    ]
    for key, article, targets, expected in links:
        source = by_key[f'reg-{key}-add01']
        title = source['title'].split(' 부칙')[0]
        heading = re.compile(r'(?m)^' + article.split()[0] + r'\s*\(([^)]+)\)')
        match = heading.search(by_key[f'reg-{targets[0]}']['text'])
        if not match:
            raise SystemExit(f'{key}: {article} 위치 확인 필요')
        # 개정 회차별로 시행일과 경과조치를 같이 보존한다. 줄 중간에서 끊긴 문장도 포함한다.
        blocks = re.split(r'(?m)^부[ \t]*칙[ \t]*$', source['text'])[1:]
        matches = [' '.join(block.split()) for block in blocks if article in block]
        if len(matches) != expected:
            raise SystemExit(f'{key} {article}: 부칙이 변경됨 — 적용 대상과 시행일 확인 필요')
        for target in targets:
            page = by_key[f'reg-{target}']
            if target == 'campus-auto-ch03' and '학생설계전공을 주전공으로' not in page['text']:
                raise SystemExit('캠퍼스자율전공 주전공 선택 조문 확인 필요')
            # 색인기가 줄 단위로 자르므로 출처와 적용 조건을 한 줄에 둔다.
            scope = ' · 신입생 입학연도별 이수학점 적용 기준' if key == 'convergence' else ''
            page['text'] += f'\n[관련 부칙 · {title} {article}({match[1]}){scope}] ' + ' / '.join(matches)


def main():
    offline = '--offline' in sys.argv
    pages = []
    for key, name, cat in REGS:
        got = split(key, name, cat, fetch(key, cat, offline))
        arts = sum(len(re.findall(r'(?m)^제\s*\d+\s*조(?:의\s*\d+)?\s*\(', p['text'])) for p in got)
        print(f'{name}: 쪽 {len(got)} · 조문 {arts} · 글자 {sum(len(p["text"]) for p in got):,}')
        pages += got
    attach_addenda(pages)
    json.dump({'crawledAt': time.strftime('%Y-%m-%d'), 'pages': pages}, open(OUT, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('→', os.path.relpath(OUT, HERE), len(pages), '쪽')


if __name__ == '__main__':
    main()

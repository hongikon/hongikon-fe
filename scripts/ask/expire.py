"""지난 일정 지우기 — 물어보기 안내 매일 갱신(BE docs/ask-data-refresh-plan.md §3). gen.py 가 fixes.py 다음에 부른다.

일정 줄(신청·접수·기간·마감·발표 …)이고 끝나는 날이 오늘(KST)보다 앞이면 그 줄을 뺀다. 규칙·자격·절차, 기록 날짜(개정·시행·공개일자·
회의 …), 날짜가 없는 줄은 날짜가 지났어도 남긴다(11-20 사용자 — 지난 정보는 지우되 중요한 정보는 남긴다).
괄호 속 지난 학기 예시('(2026-2학기는 7.7~7.13 신청, 8.5 발표 …)')는 괄호만 뺀다. 지운 줄은 data/expired.json 에 남긴다.
오늘은 ASK_TODAY(YYYY-MM-DD)로 바꿀 수 있고, ASK_EXPIRE=0 이면 지우지 않는다.
"""
import datetime, os, re

SCHEDULE = re.compile(r'신청|접수|기간|마감|발표|납부|제출|모집|면접|오리엔테이션|\bOT\b|설명회|운영|일정|등록|개강|종강|시험|행사|진행')
# 날짜가 지나도 맞는 사실(기록·적용 기준). 이 말이 있으면 일정 줄이어도 남긴다.
RECORD = re.compile(r'개정|시행|제정|공개일자|회의|작성일|입학생|학번|졸업생|부터 적용|이후 입학|이전 입학|설립|개관|준공'
                    # 자격 조건('~ 동안 … 활동을 한 학생')·기록('운영진 확인 …')·규칙 설명 예시('예) 입국일자 …')
                    r'|동안|활동을 한|운영진|예\)|예:|예시')
FULL = re.compile(r'(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})')
# 같은 줄에서 앞 날짜의 연도를 이어 쓰는 '~11.5'·'~ 11월 5일' 같은 끝 날짜
TILDE = re.compile(r'~\s*(\d{1,2})\s*[.월]\s*(\d{1,2})')
# 괄호 속 '20YY-N학기는 …' 예시의 월.일
SEMESTER = re.compile(r'(20\d\d)\s*[-학년도 ]*\s*([12])\s*학기')
MONTH_DAY = re.compile(r'(?<![\d.])(\d{1,2})\.(\d{1,2})(?![\d.])')
PAREN = re.compile(r'\s*\(([^()]*)\)')
# 괄호 속 조각 나누기: 쉼표, 또는 뒤가 숫자가 아니거나 '20YY-N학기'인 마침표('2025. 11. 17.' 같은 날짜는 안 나눈다)
PART = re.compile(r',\s*|\.\s+(?=\D|20\d\d\s*-\s*[12]\s*학기)')
NOTE = '지난 일정은 뺐어요 — 이번 학기 날짜는 학교 공지 기준이에요.'
# 지나도 남길 안내(운영진 고정). 흐름/단계 id 앞부분.
KEEP = ('tuition-committee/',)


def today():
    raw = os.environ.get('ASK_TODAY')
    if raw:
        return datetime.date.fromisoformat(raw)
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()


def _date(y, m, d):
    try:
        return datetime.date(int(y), int(m), int(d))
    except ValueError:
        return None


def end_date(text):
    """줄에 있는 가장 늦은 날짜. 연도가 있는 날짜 뒤 '~11.5' 는 그 연도로 본다. 날짜가 없으면 None."""
    dates = []
    for m in FULL.finditer(text):
        d = _date(*m.groups())
        if not d:
            continue
        dates.append(d)
        t = TILDE.search(text, m.end())
        if t:
            e = _date(d.year, *t.groups())
            if e and e < d:
                e = _date(d.year + 1, *t.groups())
            if e:
                dates.append(e)
    return max(dates) if dates else None


def _semester_end(text):
    """'20YY-N학기는 7.7~7.13 신청, 8.5 발표' 처럼 연도를 학기로만 쓴 예시의 가장 늦은 날짜."""
    s = SEMESTER.search(text)
    if not s:
        return None
    year = int(s.group(1))
    dates = [d for d in (_date(year, mm, dd) for mm, dd in MONTH_DAY.findall(text[s.end():])) if d]
    return max(dates) if dates else None


def expired(line, now):
    if not SCHEDULE.search(line) or RECORD.search(line):
        return False
    end = end_date(line)
    return end is not None and end < now


def prune_parens(line, now):
    """괄호 속이 지난 일정이면 그 괄호만 뺀다. 줄 자체가 일정 줄이면 괄호 속에 일정 낱말이 없어도 날짜가 지났으면 뺀다
    ('신청 시기: … (2026년 2월 졸업 대상은 2025. 11. 17.~2026. 1. 16.)')."""
    schedule_line = bool(SCHEDULE.search(PAREN.sub('', line)))

    def drop(m):
        inner = m.group(1)
        if RECORD.search(inner) or not (schedule_line or SCHEDULE.search(inner)):
            return m.group(0)
        # 쉼표·마침표로 나눠 지난 날짜가 든 조각만 뺀다('1~2월 소정기간 내, 2026-1학기는 1.21~2.3' → '1~2월 소정기간 내').
        # 뺀 조각 바로 뒤에서 연도 없이 이어지는 조각('8.5 발표', '… 안내 기준')도 함께 뺀다.
        kept, after_dropped = [], False
        for part in PART.split(inner):
            has_year = re.search(r'20\d\d', part) is not None
            end = end_date(part) or _semester_end(part)
            if (end is not None and end < now) or (after_dropped and (not has_year or end is None)):
                after_dropped = True
                continue
            kept.append(part)
            after_dropped = False
        if len(kept) == len(PART.split(inner)):
            return m.group(0)
        prefix = m.group(0)[:m.group(0).index('(')]
        return f"{prefix}({', '.join(kept)})" if kept else ''

    return PAREN.sub(drop, line)


def apply(flows, now=None):
    """flows(gen.py 결과)의 답 단계에서 지난 일정 줄을 뺀다. 지운 것 [{'id', 'line'}]."""
    if os.environ.get('ASK_EXPIRE') == '0':
        return []
    now = now or today()
    removed = []
    for flow in flows:
        for node_id, node in flow['nodes'].items():
            if node['kind'] != 'answer':
                continue
            nid = f"{flow['id']}/{node_id}"
            if nid.startswith(KEEP):
                continue
            before = len(removed)
            text = prune_parens(node['text'], now)
            if text != node['text']:
                removed.append({'id': nid, 'line': node['text']})
                node['text'] = text
            for sec in node['sections']:
                if 'items' in sec:
                    kept = []
                    for item in sec['items']:
                        # 괄호 속 지난 예시를 먼저 빼고, 남은 줄이 그래도 지난 일정이면 줄을 뺀다(일반 규칙은 남는다).
                        pruned = prune_parens(item, now)
                        if expired(pruned, now):
                            removed.append({'id': nid, 'line': item})
                            continue
                        if pruned != item:
                            removed.append({'id': nid, 'line': item})
                        kept.append(pruned)
                    sec['items'] = kept
                if 'table' in sec:
                    rows = []
                    for row in sec['table']['rows']:
                        if expired(' '.join(row), now):
                            removed.append({'id': nid, 'line': ' | '.join(row)})
                        else:
                            rows.append(row)
                    sec['table']['rows'] = rows
            node['sections'] = [s for s in node['sections']
                                if s.get('items') or (s.get('table') and s['table']['rows'])]
            if len(removed) > before:
                node['sections'].append({'title': '지난 일정', 'items': [NOTE]})
    return removed

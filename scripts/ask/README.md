# 물어보기 답 만들기

학교 홈페이지 안내를 받아 `src/constants/askPages.ts`(챗봇 답)를 만든다. 직접 손본 답은 `src/constants/askAnswers.ts`에 있다. 질문이 들어오면 두 파일의 흐름을 함께 보고 점수가 가장 높은 답으로 간다(`matchAskFlow`).

서버 쪽 흐름(고르기 → 답 쓰기 → 검사)과 키·설정은 BE `docs/ask-architecture.md` 에 있다.

## 안내 만들기

```sh
python3 -I scripts/ask/crawl.py     # 학교 홈페이지 → cache/(HTML, git 에 안 올림). 대상은 sources.py · sites/
python3 -I scripts/ask/extract.py   # cache/ → data/pages*.json · data/faq.json
python3 -I scripts/ask/gen.py       # data/ + topics/*.py → src/constants/askPages.ts (fixes.py 를 함께 적용)
node scripts/ask/test-routing.mjs   # cases/*.json 정답표로 질문 → 답 경로 검사
node scripts/ask/typo-eval.mjs      # 정답표 질문에 오타(쉬프트 빠뜨림·옆 글쇠·받침 빠뜨림)를 넣어 교정 전후 경로 정답률 비교
node scripts/ask/export-catalog.mjs # 흐름 → 백엔드 ask/catalog.json·sources.json(서버 LLM 분류 /ask/route 가 고르는 목록). 흐름을 바꾸면 다시 돌린다
```

- **오타 교정:** `src/utils/typoFix.ts`(es-hangul 자모 분해). 사전은 흐름의 match 낱말, '맞는 말' 판단은 흐름 답 글의 두 글자. 규칙과 이유는 파일 머리말. `cases/typo.json` 이 실제 오타 예시 정답표. 11-06 측정: 옆 글쇠 53.7→81.6%, 받침 빠뜨림 50.4→77.6%, 쉬프트 77.4→90.2%, 교정이 망친 것 6,239건 중 1건.
- **어떤 질문에 어떤 답:** `topics/*.py` 주제표. 형식은 `topics/__init__.py` 에 적혀 있다.
- **최신 공지 기준:** `fixes.py` 가 학교 안내 페이지 문구 중 최신 학사 공지와 어긋나는 곳을 바로잡는다(2026-10-25 운영진 요청). `gen.py` 가 읽는다.
- **정답표:** `cases/*.json` 에 `{"q": "질문", "expect": "흐름" | "흐름/단계" | "none"}`. 낱말을 바꾸면 꼭 테스트를 돌린다.
- **전화·위치:** `contacts.py`. 전화는 학교 부서 안내 담당정보 표(`adminOffices.ts`)와 안내 페이지에 적힌 번호만 쓴다.
- 학교 페이지가 바뀌면 crawl → extract → gen 을 다시 돌리고 `askPages.ts` 차이를 확인한다.
- `ts-hooks.mjs`: 앱 소스(.ts)를 Node 로 바로 읽게 확장자 없는 import 를 잇는다(스크립트들이 내부에서 쓴다).

## 중앙동아리(search_clubs)

```sh
python3 -I scripts/ask/clubs/crawl.py   # 총학생회 중앙동아리 66개 → data/clubs.json. 그대로 BE src/main/resources/ask/clubs.json 으로 복사
```

- 출처는 총학생회 사이트(hongikunion.com/clubs/central)의 공개 JSON 하나(robots 확인 후 요청 2번). 서버 `AskClubs` 가 읽고 `search_clubs` 도구가 쓴다. RAG 색인과 따로라 색인을 다시 만들 필요 없다.
- **개인정보:** 회장 이름 칸은 버리고, 전화·이메일·오픈채팅 꼴 문자열은 지우고, 링크 추적 꼬리표(igsh·si·utm)는 뗀다. 이모지도 지운다(화면 규칙). 학교 옛 안내의 다른 이름은 `EXTRA_ALIASES` 에 적는다.

## RAG 색인용 원문(학과 홈페이지)

```sh
python3 -I scripts/ask/depthome.py            # 학과 홈페이지 메뉴 → data/rag-depthome.json
python3 -I scripts/ask/depthome.py --faculty  # 교수진 페이지(헤드리스 Chrome으로 그려서)에서 이름·직위·연구분야만
```

```sh
python3 -I scripts/ask/regs.py                # 규정집 학칙·학사내규·학생/장학/학사행정 규정 19개 전문 → data/rag-regs.json(장마다 한 쪽, 장 없는 규정은 길이로, 부칙은 따로)
python3 -I scripts/ask/rotc.py                # 133학군단(지원·혜택·FAQ 등 상시 안내)과 대학로·화성캠퍼스 오시는 길 → data/rag-rotc.json(모집 공고 글·조직도 실명은 뺀다)
```

- 규정 원문은 `page:reg-…` 문단이 된다. 학교가 규정을 고치면(규정집 '개정' 날짜) 다시 돌리고 색인을 다시 만든다.
- 답변에 장 본문만 선택돼도 시행일을 확인할 수 있도록 `regs.py`의 `attach_addenda`가 검토한 부칙을 출처와 함께 장 끝에 붙인다. 학생설계전공 제8조 제1항은 캠퍼스자율전공의 주전공 선택 장에도 연결한다. 개정 시 연결 대상과 회차를 확인하고 `python3 -m unittest discover -s scripts/ask -p test_regs.py`로 검증한다.
- 원문을 그대로 넣고 낱말 목록은 짜지 않는다. 백엔드 `tools/embed-server/build_index.py` 가 `data/rag-*.json` 을 색인에 함께 넣는다. 이 파일이나 `sources.json` 이 바뀌면 색인을 다시 만든다(BE `docs/ask-embedding-plan.md`).
- **개인정보:** 교수진 페이지는 이름·직위·연구분야만 옮긴다(10-31 운영진 결정, `--faculty`). 학위·출신 학교·연구실·전화·이메일·사진은 읽지도 저장하지도 않는다. 교직원·연구랩·조교 소개는 페이지 위치만 남긴다. 학번 줄과 게시판 목록은 빼고, 휴대전화 번호는 지운다. 새 학과를 넣으면 결과 파일에 학생 실명·연락처가 남지 않았는지 확인한다.

## 평가(로컬 서버)

질문마다 LLM 을 부르니 **로컬 서버(local 프로필)에만** 돌린다. 결과는 `cache/eval/`(git 에 안 올림)에 남는다.

| 정답표 | 문항 | 보는 것 |
|---|---|---|
| `cases/*.json` | 2,749 | 질문 → 안내 경로. 서버 평가는 여기서 표본을 뽑는다 |
| `cases-scope/scope.json` | 39 | 범위 밖 거절·다른 대학 섞임. 매번 전부 돈다 |
| `cases-criteria/criteria.json` | 32 | 몇 과목·몇 학점·마감 같은 핵심 조건이 답에 있는지. 매번 전부 돈다 |
| `cases-dept/dept.json` | 40 | 학과 공지를 찾아 답하는지(`board`·`must`). 돌리는 스크립트는 아직 저장소에 없다 — `eval-server.mjs` 에 붙일 몫 |
| `cases-reason/reason.json` | 44 | 추론형 질문("어떻게·어떤 순서로·나는 어떻게 되나"). 아래 reason-eval |
| `cases-reason/clubs.json` | 14 | 중앙동아리(search_clubs): 목록 66개·분야·동방·모임·링크·옛 호실을 쓰지 않는지. `run.mjs <label> <base> --cases clubs` |

```sh
# 일반·범위·기준 정답표
ASK_DEV_KEY=... node scripts/ask/eval-server.mjs [--n 300] [--seed 1] [--base http://localhost:8080] [--scope-only] [--criteria-only]

# 추론형 질문: 답 모으기 → Opus 5.5 로 채점
cd scripts/ask/reason-eval
ASK_DEV_KEY=... node run.mjs <label> http://localhost:<port>
ANTHROPIC_API_KEY=... node judge.mjs <label>...
```

- `ASK_DEV_KEY` 는 `/dev/ask` 암호키 원문이다. 서버에는 그 SHA-256 값(`ASK_DEV_KEY_SHA256`)이 들어 있다.
- `judge.mjs` 는 `@anthropic-ai/sdk`·`zod` 가 필요하다. 앱 의존성에 없으니 따로 설치한 폴더에서 돌린다.
- `reason-extra.txt` 는 모델 비교 때 답 쓰기 지시에 덧붙인 추론형 지시다. 이걸 쓰는 서버 설정은 실험 빌드에만 있다.
- 결과 읽는 법과 지난 결과: BE `docs/ask-architecture.md` 5절, `docs/ask-reasoning-eval.md`.
- 키는 셸 환경변수로만 넘긴다. 파일·커밋·채팅에 적지 않는다.

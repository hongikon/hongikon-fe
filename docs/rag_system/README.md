# rag_system — 물어보기(챗봇) 앱 쪽

서버 흐름·검색·범위 규칙·설정은 백엔드 `hongikon-be/docs/rag_system/`(처음이면 `ask-architecture.md`). 여기는 앱 화면과 데이터·평가 쪽이다.

| 위치 | 담은 것 | 읽을 때 |
|---|---|---|
| `src/screens/AskTabScreen.tsx` | 하단 '물어보기' 탭(BETA, 로그인 사용자) | 탭 화면·동의·한도 안내를 고칠 때 |
| `src/screens/DevAskScreen.tsx` | 웹 `/dev/ask` 운영진 시험 화면 | 운영진 시험 화면을 고칠 때 |
| `src/constants/askPages.ts` | 답에 쓰는 학교 안내 원문(크다 — 검색으로만 본다) | 특정 안내 문구를 찾을 때 |
| `scripts/ask/README.md` | 원문 모으기, 평가 문항(`cases*/`), 평가 서버 실행법 | 원문을 늘리거나 평가를 돌릴 때 |

물어보기 앱 쪽 설계 문서(탭 계획, 앱 동작 연결 등)는 이 폴더에 두고 위 표에 한 줄을 더한다.

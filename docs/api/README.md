# api — API·스키마

앱이 부르는 함수는 `src/apis/*.ts`. 관리자 API 는 백엔드 `hongikon-be/docs/api/admin-api-spec.md`, 공개 API 전체는 백엔드 `api-docs.json`.

| 파일 | 담은 것 | 읽을 때 |
|---|---|---|
| `schema.sql` | 백엔드 MySQL 스키마 전체 DDL(리뷰 반영본), 규약(PK·문자셋·시간) | 테이블·컬럼을 확인하거나 새 테이블을 설계할 때 |
| `schema-changes.md` | 스키마 리뷰와 변경 내역 | 왜 그 컬럼이 그렇게 생겼는지 볼 때 |
| `report-api-spec.md` | 실시간 제보 API 제안(BE 공유용), 상한·카테고리 | 제보 API 를 붙이거나 값을 맞출 때 |
| `api-matching-audit.md` | 프론트 `src/apis` 와 백엔드 컨트롤러 대조(09-23) | 앱과 서버 API 가 어긋날 때 |

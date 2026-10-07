/**
 * 캠퍼스 생활 가이드(`/dev/schoollife`) 데이터. 서울캠퍼스 기준.
 *
 * 원본은 조사 초안 `홍익온_캠퍼스생활가이드_초안_2026-10-07.md`(공식 페이지 우선 조사, 2026-10-07 확인)다.
 * 초안에서 공식 출처로 확인된 내용만 옮겼고, 출처마다 다르거나 확인 못 한 것은 `caution` 에 남겼다.
 * 초안이 "앱에 쓰지 말 것"이라고 한 것(옛 번호 1393·02-320-1408, 상담 대기 7~8주, 검색 요약에만 나온 금액 등)은 넣지 않았다.
 *
 * 아직 운영진 검수 전이라 개발 화면에서만 보인다. 출시 화면으로 옮기기 전에 `status` 가 'check' 인 항목부터 부서에 확인한다.
 * 상담·인권 항목은 민감정보와 닿아 있어, 이 화면의 열람·누름 기록은 수집하지 않는다.
 */

export type SchoolLifeCategory = 'emergency' | 'health' | 'counsel' | 'academic' | 'career' | 'campus'

export const SCHOOL_LIFE_CATEGORIES: { id: SchoolLifeCategory; label: string }[] = [
  { id: 'emergency', label: '긴급·안전' },
  { id: 'health', label: '건강·보험' },
  { id: 'counsel', label: '상담·인권' },
  { id: 'academic', label: '학사·행정' },
  { id: 'career', label: '취업·진로' },
  { id: 'campus', label: '캠퍼스 생활' },
]

/** verified = 공식 출처나 부서에서 확인 / check = 일부만 확인돼 출시 전 부서 확인 필요 */
export type SchoolLifeStatus = 'verified' | 'check'

export interface SchoolLifeGuide {
  id: string
  category: SchoolLifeCategory
  /** "~할 때" 상황으로 쓴 제목 */
  title: string
  summary: string
  /** 이용할 수 있는 것(또는 준비할 서류) */
  offers?: string[]
  /** offers 목록의 머리말. 없으면 '이용할 수 있는 것' */
  offersLabel?: string
  /** 할 일(순서대로) */
  steps?: string[]
  /** 장소·운영 시간·연락처처럼 이름표가 붙는 정보 */
  facts?: { label: string; value: string }[]
  links?: { label: string; url: string }[]
  status: SchoolLifeStatus
  /** 확인 못 했거나 출처마다 다른 점, 꼭 알아 둘 점 */
  caution?: string
  /** 출처·확인일 */
  source: string
}

/** 초안 조사일. 공식 페이지 대부분에 수정일이 없어 화면에 이 날짜를 확인일로 보여 준다. */
export const SCHOOL_LIFE_CHECKED_AT = '2026-10-07'

/** 긴급 연락처(위기상담 섹션). 1393 은 2024-01-01 부터 109 로 통합돼 넣지 않는다. */
export const EMERGENCY_CONTACTS: { number: string; label: string; note: string }[] = [
  { number: '119', label: '응급 상황', note: '생명이 위험할 때, 24시간' },
  { number: '112', label: '범죄·위협', note: '24시간' },
  { number: '109', label: '자살예방상담전화', note: '24시간·무료' },
  { number: '1577-0199', label: '정신건강 위기상담전화', note: '가까운 정신건강복지센터로 연결' },
  { number: '1366', label: '여성긴급전화', note: '성폭력·가정폭력 상담, 24시간' },
  { number: '1577-1366', label: '다누리콜센터', note: '다국어(13개 언어) 상담' },
  { number: '02-320-1114', label: '서울캠퍼스 대표번호', note: '교내 부서 연결' },
]

export const SCHOOL_LIFE_GUIDES: SchoolLifeGuide[] = [
  // ── 긴급·안전 ──────────────────────────────────────────
  {
    id: 'crisis',
    category: 'emergency',
    title: '지금 위험하다고 느낄 때',
    summary:
      '자해·자살 충동, 다른 사람을 해치고 싶은 충동이 들거나 가까운 사람의 일로 너무 고통스러울 때는 신청서 없이 바로 도움을 받을 수 있어요. 생명이 위험하면 119나 가까운 응급실이 먼저예요.',
    steps: [
      '지금 당장 위험하면 119에 전화하거나 응급실로 가요.',
      '평일 9~17시라면 학생상담센터(Q동 301호)에 가서 "위기상담"이라고 말해요. 당일에 상담받을 수 있어요.',
      '밤이나 주말이라면 109(24시간)에 전화해요.',
    ],
    facts: [
      { label: '학교 위기상담', value: '학생상담센터 Q동 301호, 월~금 9:00~17:00' },
      { label: '연락처', value: '02-320-1356' },
    ],
    links: [
      { label: '학교 위기상담 안내', url: 'https://counsel1.hongik.ac.kr/counsel1/0204.do' },
      { label: '109 안내', url: 'https://www.129.go.kr/109' },
    ],
    status: 'verified',
    caution: '학교 위기상담 페이지에는 아직 1393 이 적혀 있지만 2024년부터 109 로 통합됐어요.',
    source: '학생상담센터 위기상담 페이지, 보건복지부 보도자료 · 2026-10-07 확인',
  },
  {
    id: 'campus-safety',
    category: 'emergency',
    title: '교내에서 위급하거나 도움이 필요할 때',
    summary:
      '서울캠퍼스의 종합상황실·경비실·야간 안심귀가를 안내하는 공식 페이지는 찾지 못했어요. 긴급하면 112·119가 먼저이고, 교내 연락은 대표번호로 연결을 요청해요.',
    steps: [
      '긴급 상황이면 112나 119에 먼저 신고해요.',
      '교내 문의는 대표번호 02-320-1114 로 해당 부서 연결을 요청해요.',
      '부서별 번호는 학교 공식 전화번호 찾기에서 찾아요.',
    ],
    facts: [{ label: '대표번호', value: '02-320-1114' }],
    links: [{ label: '학교 전화번호 찾기', url: 'https://www.hongik.ac.kr/kr/introduction/search-phone.do' }],
    status: 'check',
    caution: '종합상황실 24시간 번호, 야간 귀가 동행 서비스, 교내 AED·비상벨 위치는 확인하지 못했어요.',
    source: '홍익대 대표번호 · 2026-10-07 확인',
  },

  // ── 건강·보험 ──────────────────────────────────────────
  {
    id: 'insurance',
    category: 'health',
    title: '교내에서 다쳤을 때 — 학교 보험으로 치료비 청구',
    summary:
      '학교 안에서 다친 재학생은 학교경영자배상책임보험으로 치료비를 청구할 수 있어요. 사고일로부터 180일까지의 치료비를 최대 300만 원까지 보상받고, 서류는 소속 학과사무실에 내면 총무팀으로 전달돼요.',
    steps: [
      '치료를 받으며 영수증·처방전을 모아 둬요. 치료가 다 끝난 뒤 한 번에 청구하는 게 좋아요.',
      '개인정보처리 동의서와 사고경위서 양식을 받아요. 총무팀에 직접 요청하거나, 학과사무실을 통해 요청할 수 있어요.',
      '아래 서류를 모아 소속 학과사무실에 내요.',
    ],
    offersLabel: '제출 서류',
    offers: [
      '개인정보처리 동의서(양식)',
      '사고경위서(양식, 작성 예시 참고)',
      '재학증명서',
      '진단서 — 진단명이 적힌 처방전·진료확인서·소견서로 대신 가능',
      '진료비 계산서(영수증) — 약값은 처방전에 따른 것만',
      '진료비 세부내역서 — 비급여 진료비가 있으면 필수',
      '신분증 사본, 통장 사본',
    ],
    facts: [
      { label: '대상', value: '교내 사고만(교외 활동·통학 중 사고는 제외)' },
      { label: '보상', value: '사고일로부터 180일까지, 최대 300만 원' },
      { label: '서류 제출', value: '소속 학과사무실' },
      { label: '보험 문의', value: '사무처 총무팀 02-320-3127 (문헌관 MH동 1층, 09:00~17:30, 동절기 ~17:00)' },
    ],
    status: 'verified',
    caution:
      '재활·충격파 치료는 보통 10회 정도까지는 별도 심사 없이, 그보다 많으면 심사 후 보상돼요. 사고 내용에 따라 서류를 더 요청받을 수 있어요.',
    source: '총무팀 유선 안내·안내 메일 · 2026-10-07 부서 직접 확인',
  },
  {
    id: 'health-center',
    category: 'health',
    title: '몸이 안 좋을 때 — 건강진료센터',
    summary:
      '학생회관(G동) 1층에 있는 교내 의료기관이에요. 내과 진료와 투약, 가벼운 외상 처치와 응급처치를 하고, 안정실과 목발 대여도 있어요.',
    offers: [
      '내과 진료·투약',
      '가벼운 외상 치료, 일차 응급처치',
      '구급 의약품 지급',
      '안정실(휴식 공간), 목발 대여',
      '기본 검사: CBC, 혈당·당화혈색소, 혈압, 체지방, 9종 혈액검사',
      '상담: 금연·금주, 질병 휴학, 해외여행 예방접종, 생리공결제 이용',
    ],
    steps: [
      '운영 시간에 학생회관(G동) 1층으로 가요.',
      '검사 비용이나 준비 사항(공복 등)은 미리 전화로 물어봐요.',
      '응급 상황이면 119가 먼저예요.',
    ],
    facts: [
      { label: '장소', value: '학생회관(G동) 1층' },
      { label: '운영 시간', value: '09:00~17:30, 동절기 09:00~17:00' },
      { label: '연락처', value: '02-320-1375' },
    ],
    links: [
      { label: '건강진료센터 소개', url: 'https://www.hongik.ac.kr/kr/introduction/subsidiary.do?mode=view&articleNo=78386' },
    ],
    status: 'check',
    caution: '이용 대상, 비용(무료 여부), 학생증 필요 여부, 상비약 품목, 점심·방학 운영은 공식 자료에 없어요.',
    source: '홍익대 부속기관 페이지 · 2026-10-07 확인',
  },
  {
    id: 'field-practice-insurance',
    category: 'health',
    title: '현장실습 중 다쳤을 때',
    summary: '현장실습학기제 참여 학생은 실습기관이 산재보험에 가입하고, 학교가 상해보험 가입을 지원해요.',
    steps: [
      '실습기관 담당자에게 사고 사실을 알리고 산재 처리 여부를 확인해요.',
      '현장실습지원센터에 학교 상해보험 청구 절차를 문의해요.',
      '진단서·영수증 같은 치료 서류를 보관해요.',
    ],
    facts: [{ label: '현장실습지원센터', value: '02-320-3140, coop@hongik.ac.kr' }],
    links: [
      { label: '관련 학교 뉴스(2025-05-21)', url: 'https://www.hongik.ac.kr/kr/newscenter/news.do?mode=view&articleNo=136859' },
    ],
    status: 'check',
    caution: '보험사, 보장 내용, 청구 절차, 2026학년도 운영 여부는 확인하지 못했어요.',
    source: '홍익대 뉴스(2025-05-21) · 2026-10-07 확인',
  },

  // ── 상담·인권 ──────────────────────────────────────────
  {
    id: 'counseling',
    category: 'counsel',
    title: '마음이 힘들 때 — 학생상담센터',
    summary:
      '우울하거나 불안할 때, 관계·진로·학교생활 적응이 버거울 때 전문 상담사와 1:1로 이야기할 수 있어요. 휴학생·대학원생을 포함한 재학생이면 이용할 수 있고, 인적 사항과 상담 내용은 비밀이 보장돼요.',
    offers: [
      '개인상담: 주 1회 50분',
      '집단상담: 대인관계, 자아성장, 진로탐색, 스트레스 대처, 발표 불안 등',
      '심리검사와 해석상담: MBTI, TCI, MMPI-2, CTI, HOLLAND',
      '유학생상담: 영어·중국어',
      '위기상담: 신청서 없이 당일',
      '정신건강 심리상담 바우처 의뢰서 발급(약 1~3주)',
    ],
    steps: [
      '센터 홈페이지의 상담/검사 신청에서 서울캠퍼스 신청서를 작성해요. 전화·방문·이메일로도 신청할 수 있어요.',
      '접수상담 때 받고 싶은 도움을 이야기하고, 필요하면 심리검사를 받아요.',
      '상담사가 배정되면 정해진 날짜에 상담을 받아요.',
    ],
    facts: [
      { label: '장소', value: '정보통신센터(Q동) 3층 301호' },
      { label: '운영 시간', value: '월~금 9:00~17:00 (점심 12:00~13:00)' },
      { label: '연락처', value: '02-320-1356, higuidance@hongik.ac.kr' },
    ],
    links: [
      { label: '학생상담센터', url: 'https://counsel1.hongik.ac.kr/counsel1/main.do' },
      { label: '상담 신청(서울)', url: 'https://forms.gle/Sw6g4iMtUbtx9Ne27' },
      { label: '검사 신청(서울)', url: 'https://forms.gle/7xPuZW9zSoErBHrF9' },
    ],
    status: 'check',
    caution: '비용(무료 여부)은 공식 문구가 없어요. 개인상담 회기 수가 페이지마다 달라요(10~15회기 / 기본 15회).',
    source: '학생상담센터 홈페이지 · 2026-10-07 확인',
  },
  {
    id: 'human-rights',
    category: 'counsel',
    title: '성희롱·성폭력·인권침해를 겪었을 때 — 인권센터',
    summary:
      '성희롱, 성폭력, 인권침해를 겪었거나 목격했을 때 상담하고 신고할 수 있어요. 방문·전화·이메일로 연락할 수 있고 온라인 사이버신고센터도 있어요.',
    steps: [
      '안전이 먼저예요. 급하면 112나 119에 연락해요.',
      '인권센터에 전화나 이메일로 연락하거나 평일에 찾아가요.',
      '바로 말하기 어렵다면 사이버신고센터를 쓰거나 1366(24시간)에 먼저 연락할 수 있어요.',
    ],
    facts: [
      { label: '장소', value: '정보통신센터(Q동) 2층 202호' },
      { label: '연락처', value: '02-320-1378, humanrights1@hongik.ac.kr' },
    ],
    links: [
      { label: '인권센터', url: 'https://inno.hongik.ac.kr/help/' },
      { label: '사이버신고센터', url: 'https://inno.hongik.ac.kr/help/board/6' },
    ],
    status: 'check',
    caution:
      '위치가 출처마다 달라요(Q동 202호 / 301호). 센터 사이트 마지막 공지가 2024-08 이라 운영 시간, 익명 신고 가능 여부를 확인해야 해요.',
    source: '인권센터 사이트, 학생처 안내 · 2026-10-07 확인',
  },
  {
    id: 'disability',
    category: 'counsel',
    title: '장애가 있어 학교생활 지원이 필요할 때',
    summary: '장애가 있는 재학생이 수업과 생활에서 불편을 덜 겪도록 학습·생활·복지를 지원해요.',
    offers: [
      '학습: 우선 수강신청, 교육지원인력(도우미·속기·수어통역), 수업·시험 편의',
      '생활·복지: 기숙사 우선 배정, 복지장학금, 도서 대출 대행, 보조공학기기',
      '개별상담과 고충처리',
    ],
    steps: [
      '장애학생으로 등록돼 있는지 확인하고 필요한 지원을 문의해요.',
      '이메일, 카카오톡 오픈채팅, 전화, 방문 중 편한 방법으로 면담을 신청해요.',
      '학기 초에 개인별 지원계획을 신청해요.',
    ],
    facts: [
      { label: '장소', value: '학생회관 1층' },
      { label: '연락처', value: '02-320-1052, hi_ablecenter@hongik.ac.kr' },
      { label: '오픈채팅', value: '홍익대학교 장애학생지원센터 (hongikable)' },
    ],
    links: [{ label: '장애학생지원센터', url: 'https://ablecenter.hongik.ac.kr' }],
    status: 'check',
    caution: '위치·전화는 학생처 표에만 있고 센터 페이지에서는 확인하지 못했어요. 운영 시간은 미확인이에요.',
    source: '학생처 담당정보, 대학생활 페이지 · 2026-10-07 확인',
  },

  // ── 학사·행정 ──────────────────────────────────────────
  {
    id: 'certificate',
    category: 'academic',
    title: '증명서가 필요할 때 (재학·성적·졸업예정)',
    summary: '인터넷증명발급(certpia)이나 교내 무인발급기로 받을 수 있어요. 팩스·우편 신청도 돼요.',
    steps: [
      '온라인: hongik.certpia.com 에서 신청하고 출력해요.',
      '교내: 문헌관(MH동) 1층 무인발급기를 써요.',
      '무인발급기로 안 되는 증명서는 학사지원팀에 문의해요.',
    ],
    facts: [
      { label: '무인발급기', value: '문헌관(MH동) 1층, 08:00~21:00' },
      { label: '학사지원팀(증명)', value: '02-320-1026~7' },
      { label: '팩스·우편', value: '팩스 약 3시간, 우편 3~5 영업일' },
    ],
    links: [
      { label: '증명서 발급 안내', url: 'https://www.hongik.ac.kr/kr/life/certificate-issuance.do' },
      { label: '인터넷증명발급', url: 'https://hongik.certpia.com/' },
    ],
    status: 'check',
    caution: '수수료는 "졸업 여부와 언어에 따라 다르다"는 것만 확인했어요.',
    source: '홍익대 증명서 발급 페이지 · 2026-10-07 확인',
  },
  {
    id: 'scholarship',
    category: 'academic',
    title: '장학금을 받고 싶을 때',
    summary:
      '교내장학금은 성적우수·가계지원, 계속지급, 봉사, 교외장학금으로 나뉘어요. 국가장학금 1차를 신청하면 학과 선발 교내장학금 7종에 자동으로 신청돼요.',
    steps: [
      '매 학기 한국장학재단에서 국가장학금 1차를 신청해요.',
      '학과별로 서류가 더 필요할 수 있어 학과 사무실 공지를 확인해요.',
      '봉사·교외장학금은 따로 신청해야 해서 학교 장학 공지를 확인해요.',
    ],
    facts: [
      { label: '장학팀', value: '학생회관 2층, 02-320-1045' },
      { label: '국가장학금·학자금대출', value: '02-320-3211' },
      { label: '교내·국가근로', value: '02-320-3212' },
    ],
    links: [{ label: '장학 안내', url: 'https://www.hongik.ac.kr/kr/education/scholarship-overview.do' }],
    status: 'verified',
    caution: '직전 학기 사회봉사 15시간 이상이면 일부 교내장학생 선발 대상이 돼요.',
    source: '홍익대 장학 페이지, 학생처 담당정보 · 2026-10-07 확인',
  },
  {
    id: 'leave',
    category: 'academic',
    title: '휴학·복학하고 싶을 때',
    summary: '일반휴학과 복학은 클래스넷에서 정해진 기간에 신청해요. 재입학은 원서를 학사지원팀에 내요.',
    steps: [
      '학교 공지에서 학기별 휴·복학 안내를 확인해요(1학기는 1월 말, 2학기는 7월 말쯤).',
      '클래스넷 학사/학적 > 휴/복학/휴학연장에서 신청해요.',
      '군입대휴학은 입대 10일 전부터 전날까지 별도 메뉴에서, 질병·임신출산육아·창업휴학은 증빙서류를 들고 학사지원팀을 방문해요.',
    ],
    facts: [
      { label: '학사지원팀', value: '02-320-1037~9, support@hongik.ac.kr' },
      { label: '주의', value: '휴학이 끝났는데 복학·연장을 안 하면 미복학 제적돼요' },
    ],
    links: [
      { label: '휴학 안내', url: 'https://www.hongik.ac.kr/kr/education/leave-of-absence.do' },
      { label: '복학 안내', url: 'https://www.hongik.ac.kr/kr/education/going-back-to-school.do' },
    ],
    status: 'verified',
    caution:
      '신입생은 입학 후 1년간 일반휴학을 할 수 없어요(군입대·질병 예외). 일반·질병휴학은 합쳐서 최대 6학기, 한 번에 2학기까지예요.',
    source: '홍익대 휴학·복학 페이지 · 2026-10-07 확인',
  },
  {
    id: 'student-card',
    category: 'academic',
    title: '학생증을 받거나 잃어버렸을 때',
    summary:
      '학생증은 신한은행 체크카드형이고 수수료는 무료예요. 신규·재발급 모두 신한 SOL 앱에서 언제든 신청할 수 있고, 모바일 학생증은 헤이영캠퍼스 앱에서 발급해요.',
    steps: [
      '신한 SOL → 상품 → 카드 → 체크카드 → 학생증 체크카드 신청. 외국인은 신한은행 홈페이지에서 예약 후 지점 방문.',
      'MY HONGIK에서 휴대폰 번호를 최신으로 바꿔 둬요. 1~2주 뒤 학교 문자를 받으면 1개월 안에 찾아가요.',
      '잃어버리면 신한은행(1577-8000)에 분실신고하고, 21시 이후 건물 출입이 필요하면 종합통제실(와우관 2층)에 분실·사용 등록해요.',
      '모바일 학생증: 헤이영캠퍼스 → 홍익대학교 → 클래스넷 로그인 → 신한 계좌 인증.',
    ],
    facts: [
      { label: '신한은행 홍익대지점', value: '홍문관(R동) 로비층, 평일 09:00~16:00, 02-6023-3950' },
      { label: '학적 조회 오류', value: '학사지원팀 02-320-1089' },
      { label: '헤이영캠퍼스', value: '1599-8035 (09~18시)' },
    ],
    links: [{ label: '학생증 발급 안내', url: 'https://www.hongik.ac.kr/kr/life/seoul-student-card-issuance.do' }],
    status: 'verified',
    caution: '종합통제실 운영 시간과 전화번호는 확인하지 못했어요.',
    source: '홍익대 학생증 페이지, 2026학년도 학생증 신청 공지 · 2026-10-07 확인',
  },
  {
    id: 'lost-found',
    category: 'academic',
    title: '물건을 잃어버렸거나 주웠을 때',
    summary: '분실물 관리는 학사지원팀 담당이에요. 따로 정리된 분실물 센터 안내는 찾지 못했어요.',
    steps: [
      '잃어버린 건물의 경비실이나 학과 사무실에 먼저 물어봐요.',
      '학사지원팀에 분실물이 접수됐는지 문의해요.',
      '학생증이면 신한은행 분실신고도 같이 해요.',
    ],
    facts: [{ label: '학사지원팀', value: '02-320-1026, 1027, 1037~1039' }],
    status: 'check',
    caution: '보관 장소, 보관 기간, 찾는 절차는 확인하지 못했어요.',
    source: '홍익대 행정기관 업무 소개 · 2026-10-07 확인',
  },
  {
    id: 'it-help',
    category: 'academic',
    title: 'Wi-Fi·이메일·포털 계정이 안 될 때',
    summary: '클래스넷, 이메일, 홈페이지, 무선랜은 정보전산원 담당이에요.',
    steps: [
      'Wi-Fi: Hongik_wifi_info 에 접속한 뒤 wifi.hongik.ac.kr 안내대로 설정해요.',
      'Office 365 이메일 비밀번호는 공식 비밀번호 찾기 페이지에서 재설정해요.',
      '해결되지 않으면 정보전산원에 문의해요.',
    ],
    facts: [
      { label: '정보전산원', value: 'Q동 9~10층, 02-320-1402' },
      { label: '운영 시간', value: '평일 09:00~17:30, 동절기 ~17:00' },
    ],
    links: [
      { label: '정보전산원', url: 'https://it.hongik.ac.kr' },
      { label: 'Office 365 비밀번호 찾기', url: 'https://www.hongik.ac.kr/kr/life/office365-findpw.do' },
    ],
    status: 'verified',
    source: '정보전산원, 학교 Office 365 안내 · 2026-10-07 확인',
  },

  // ── 취업·진로 ──────────────────────────────────────────
  {
    id: 'career-consulting',
    category: 'career',
    title: '취업 준비 — 1:1 대면 컨설팅',
    summary:
      '취업진로지원센터에서 컨설턴트와 1:1로 진로·취업 상담, 이력서·자소서 첨삭, 면접 코칭을 무료로 받을 수 있어요. 일정은 매달 공지되고 선착순 예약이에요.',
    steps: [
      '센터 공지에서 그달의 "1:1 대면 집중컨설팅 일정 안내"를 확인해요.',
      '공지의 예약 링크로 시간을 잡아요(1인 월 2회까지).',
      '첨삭할 서류는 상담 2일 전 23:00까지 내요.',
      '취소는 4일 전까지 전화로 해요. 노쇼하면 6개월간 예약이 제한돼요.',
    ],
    facts: [
      { label: '장소', value: '정보통신센터(Q동) Q302' },
      { label: '연락처', value: '02-320-1361, 1362, careerjob@hongik.ac.kr' },
      { label: '대상', value: '서울캠퍼스 재학·휴학생, 졸업 2년 이내, 대학원생(2026년 10월 공지)' },
    ],
    links: [{ label: '취업진로지원센터 공지', url: 'https://oia.hongik.ac.kr/career/board/1' }],
    status: 'verified',
    caution: '예약 링크는 매달 바뀌어 공지 목록으로 연결해요.',
    source: '취업진로지원센터 공지(2026-09-21) · 2026-10-07 확인',
  },
  {
    id: 'career-read',
    category: 'career',
    title: '진로 방향이 고민될 때 — READ 진로상담',
    summary: '강점과 직무 적합도를 검사로 분석한 뒤 컨설턴트와 1:1로 진로 방향을 잡는 상담이에요.',
    steps: [
      '공지에서 그달의 "READ 진로상담 일정 안내"를 확인해요.',
      '공지의 예약 링크로 예약해요(1인 월 1회).',
      '상담 2일 전에 받은 링크로 사전 검사를 마쳐요.',
    ],
    facts: [
      { label: '장소', value: '정보통신센터 Q307' },
      { label: '연락처', value: '02-320-1361, 3142, job4@hongik.ac.kr' },
    ],
    links: [{ label: '취업진로지원센터 공지', url: 'https://oia.hongik.ac.kr/career/board/1' }],
    status: 'verified',
    caution: '예약 화면의 표시 시간이 실제와 달라요(예: 화면 18:00 = 실제 13:00).',
    source: '취업진로지원센터 공지(2026-09-21) · 2026-10-07 확인',
  },
  {
    id: 'career-ai',
    category: 'career',
    title: '혼자 연습하고 싶을 때 — AI 자소서·면접',
    summary:
      '취업진로지원센터 홈페이지에서 AI 자소서 분석, AI 모의면접, NCS·인적성 검사를 무료로 횟수 제한 없이 쓸 수 있어요.',
    steps: ['센터 홈페이지에 로그인해요(학생 인증).', "'AI 합격솔루션' 배너를 눌러요."],
    facts: [
      { label: '대상', value: '재학생, 휴학생, 졸업생' },
      { label: '이용 기간', value: '2026-05-01 ~ 2027-04-30' },
    ],
    links: [{ label: '취업진로지원센터', url: 'https://inno.hongik.ac.kr/career' }],
    status: 'verified',
    source: '취업진로지원센터 공지(2026-10-01) · 2026-10-07 확인',
  },
  {
    id: 'internship',
    category: 'career',
    title: '학점 받는 인턴십 — 현장실습',
    summary:
      '학교와 협약한 기관에서 전공 관련 실습을 하고 학점을 받아요. 모집 확인부터 보고서까지 현장실습 시스템에서 해요.',
    offers: ['학기제(16주 이상): 12학점', '계절학기: 4~8주 미만 3학점, 8주 이상 6학점', '재학 중 최대 18학점 인정'],
    steps: [
      '현장실습 시스템에 로그인해 기관별 운영계획서(인원·전공·기간·지원비)를 확인해요.',
      '기관별 마감 안에 지원해요.',
      '선발되면 사전직무교육 보고서와 3자 협약 후 실습하고 보고서를 내요.',
    ],
    facts: [{ label: '현장실습지원센터', value: '02-320-3140, coop@hongik.ac.kr' }],
    links: [{ label: '현장실습 시스템', url: 'https://coop.hongik.ac.kr/index.do' }],
    status: 'check',
    caution: '학점 기준은 최신 학칙과 대조가 필요해요. 사무실 위치는 확인하지 못했어요.',
    source: '현장실습 시스템 공지(2026-06-17, 08-18) · 2026-10-07 확인',
  },
  {
    id: 'startup',
    category: 'career',
    title: '창업에 관심 있을 때',
    summary:
      '창업 강좌·동아리·특강·경진대회·창업장학금은 창업교육센터, 입주 공간과 사업화 지원은 창업보육센터가 맡아요.',
    steps: ['창업교육센터 사이트에서 특강·동아리 모집 공지를 확인해요.', '입주를 원하면 창업보육센터 모집 공고를 확인해요.'],
    facts: [{ label: '창업교육센터', value: 'T동 702호, 02-320-2348, hongik.startup@hongik.ac.kr' }],
    links: [{ label: '창업교육센터', url: 'https://changup-edu1.hongik.ac.kr' }],
    status: 'verified',
    caution: '운영 시간과 창업보육센터 연락처는 확인하지 못했어요.',
    source: '창업교육센터 공지(2026-09) · 2026-10-07 확인',
  },

  // ── 캠퍼스 생활 ────────────────────────────────────────
  {
    id: 'student-affairs',
    category: 'campus',
    title: '동아리·학생회 일로 도움이 필요할 때 — 학생지원팀',
    summary:
      '학생회·동아리 지원, 행사 장소 배정, 학생회관 관리, 학생 건의, 사회봉사, 식당 같은 후생시설, 기숙사 업무를 맡아요.',
    steps: [
      '동아리·학생회 행사 장소는 학생지원팀 동아리 담당(02-320-3207)에 문의해요.',
      '건의사항은 학생지원팀에 전화나 이메일로 내요.',
      '사회봉사 실적은 확인서를 소속 학과 사무실에 내면 등록돼요.',
    ],
    facts: [
      { label: '장소', value: '학생회관 2층 201호' },
      { label: '운영 시간', value: '09:00~17:30, 동절기 ~17:00' },
      { label: '연락처', value: '02-320-1048, studentaffairs@hongik.ac.kr' },
      { label: '총학생회', value: '학생회관(G동) 3층 310호, 02-320-1440' },
    ],
    links: [
      { label: '학생지원팀', url: 'https://www.hongik.ac.kr/kr/introduction/administrative.do?mode=view&articleNo=28061' },
    ],
    status: 'verified',
    source: '홍익대 행정기관(학생처) 페이지 · 2026-10-07 확인',
  },
  {
    id: 'venue',
    category: 'campus',
    title: '행사·모임 장소를 빌리고 싶을 때',
    summary:
      '학생회·동아리 행사 장소는 학생지원팀, 그 밖의 행사장 대관은 관재팀이 맡아요. 학교 홈페이지 "시설예약"은 세종캠퍼스 시설이에요.',
    steps: [
      '동아리·학생회 행사면 학생지원팀(02-320-3207 / 3208)에 문의해요.',
      '그 밖의 행사장은 관재팀(02-320-3123)에 조건과 절차를 문의해요.',
    ],
    facts: [{ label: '관재팀', value: '문헌관(MH동) 1층, 02-320-3123, property@hongik.ac.kr' }],
    status: 'check',
    caution: '서울캠퍼스 대관 신청서, 비용, 기한은 확인하지 못했어요.',
    source: '홍익대 행정기관 페이지 · 2026-10-07 확인',
  },
  {
    id: 'library',
    category: 'campus',
    title: '도서관 좌석·스터디룸',
    summary:
      '열람실은 좌석배정시스템으로 운영되고 학생증이나 모바일 학생증이 필요해요. 스터디룸은 도서관 홈페이지에서 예약해요.',
    facts: [
      { label: '열람실', value: '06:00~23:00 (제4공학관 T동 열람실 1곳은 24시간)' },
      { label: '자료실(학기 중)', value: '평일 09:00~20:00, 토 09:00~15:00' },
      { label: '자료실(방학 중)', value: '평일 10:00~16:00, 토 09:00~15:00' },
      { label: '대출 문의', value: 'libserv@hongik.ac.kr' },
    ],
    links: [{ label: '중앙도서관', url: 'https://honors.hongik.ac.kr/' }],
    status: 'verified',
    caution: '스터디룸 예약 규칙은 옛 사이트에서만 확인돼 도서관 홈페이지에서 다시 봐야 해요.',
    source: '중앙도서관 소개 페이지 · 2026-10-07 확인',
  },
  {
    id: 'cafeteria',
    category: 'campus',
    title: '학식 메뉴와 식당',
    summary: '공식 식당 페이지와 식단 페이지에서 그 주 메뉴를 볼 수 있어요.',
    facts: [{ label: '교직원·학생식당', value: '세움관(B동) 1층, 점심 11:00~14:00' }],
    links: [{ label: '서울캠퍼스 식당', url: 'https://www.hongik.ac.kr/kr/life/seoul-cafeteria-view.do' }],
    status: 'check',
    caution: '저녁 시간, 가격, 기숙사 식당 정보는 검색 요약에만 있어 넣지 않았어요. 원문 확인이 필요해요.',
    source: '홍익대 식당 페이지(점심 시간만 원문 확인) · 2026-10-07 확인',
  },
]

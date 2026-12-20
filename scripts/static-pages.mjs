// hongikon.com 의 정적 안내 페이지(/terms, /privacy, /support, /account-deletion, /licenses, /app).
// scripts/fix-web-export.mjs 가 `expo export -p web` 뒤에 불러 dist/<slug>/index.html 로 쓴다.
// 스토어 심사·외부 링크(App Store 지원 URL, Google Play 계정 삭제 URL, 크롤러 User-Agent 연락처)용이라
// 앱(자바스크립트)을 띄우지 않고 바로 읽히는 HTML 로 만든다.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const SUPPORT_EMAIL = 'hongikonsupport@gmail.com'
const OPERATOR = '홍익온 운영팀'

export const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const FOOTER_LINKS = [
  ['/support/', '고객 지원'],
  ['/terms', '이용약관'],
  ['/privacy', '개인정보 처리방침'],
  ['/account-deletion/', '계정 삭제'],
  ['/licenses/', '오픈소스 라이선스'],
  ['/', '홍익온 열기'],
]

/** 공통 틀. body 는 이미 이스케이프된 HTML 이다. */
export function page(title, body, { description = '' } = {}) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)} | 홍익온</title>
${description ? `<meta name="description" content="${escapeHtml(description)}" />\n` : ''}<link rel="icon" type="image/png" href="/favicon.png" />
<style>
  :root { color-scheme: light; }
  body { margin: 0; background: #fff; color: #111; font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 32px 20px 64px; }
  header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  header img { width: 28px; height: 28px; border-radius: 7px; }
  header span { font-weight: 700; color: #05014A; }
  h1 { font-size: 24px; margin: 16px 0 24px; }
  h2 { font-size: 18px; margin: 32px 0 12px; }
  p, li { line-height: 1.75; font-size: 15px; color: #333; word-break: keep-all; overflow-wrap: anywhere; }
  ol, ul { padding-left: 22px; }
  a { color: #05014A; }
  .body { white-space: pre-wrap; line-height: 1.75; font-size: 15px; color: #333; word-break: keep-all; overflow-wrap: anywhere; }
  .note { font-size: 13px; color: #666; }
  .card { background: #F2F2F2; border-radius: 12px; padding: 14px 16px; margin: 12px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { text-align: left; vertical-align: top; padding: 8px 6px; border-bottom: 1px solid #e5e5e5; word-break: keep-all; overflow-wrap: anywhere; }
  details { border-bottom: 1px solid #e5e5e5; padding: 8px 0; }
  summary { cursor: pointer; font-size: 14px; }
  summary small { color: #666; }
  pre { white-space: pre-wrap; font-size: 12px; line-height: 1.5; color: #444; background: #F7F7F7; padding: 10px; border-radius: 8px; overflow-wrap: anywhere; }
  footer { margin-top: 40px; font-size: 13px; color: #888; line-height: 2; }
</style>
</head>
<body>
<main>
  <header><img src="/favicon.png" alt="" /><span>홍익온</span></header>
  <h1>${escapeHtml(title)}</h1>
${body}
  <footer>${FOOTER_LINKS.map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ')}</footer>
</main>
</body>
</html>
`
}

/** 이용약관·개인정보 처리방침: 원문(legalText.ts)을 그대로 보여 준다. */
export function legalPage(title, text) {
  return page(title, `  <div class="body">${escapeHtml(text)}</div>`)
}

const mail = (subject) =>
  `<a href="mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}">${SUPPORT_EMAIL}</a>`

/** /support/ — App Store "지원 URL", 크롤러 User-Agent 의 연락처. */
export function supportPage(unofficialNotice) {
  return page(
    '고객 지원',
    `  <p>홍익온은 홍익대학교 서울캠퍼스 지도, 학교·학과 공지 모아보기, 제휴 혜택, 실시간 제보를 한곳에서 보는 앱이에요.</p>
  <div class="card">
    <p><strong>운영 주체</strong> ${OPERATOR}<br />${escapeHtml(unofficialNotice)}</p>
  </div>

  <h2>문의하기</h2>
  <ul>
    <li>이메일: ${mail('[홍익온] 문의')}</li>
    <li>앱 안에서: 설정 &gt; 문의하기 (로그인하지 않아도 보낼 수 있어요)</li>
  </ul>
  <p>보내 주신 문의는 영업일 기준 2일 안에 답변하는 것을 목표로 해요. 답변을 받으려면 앱 문의에 이메일을 함께 적어 주세요.</p>

  <h2>부적절한 제보 신고·사용자 숨기기</h2>
  <ul>
    <li>지도에서 제보를 누른 뒤 <strong>신고</strong>를 눌러 사유(허위 정보, 스팸·광고, 욕설·혐오, 개인정보 노출, 기타)를 고르면 운영진에게 전달돼요. 신고된 제보는 24시간 안에 확인해 조치하는 것을 원칙으로 해요.</li>
    <li>특정 사용자의 제보를 보고 싶지 않으면 같은 화면에서 <strong>이 사용자 숨기기</strong>를 누르세요. 설정 &gt; 숨긴 사용자에서 다시 볼 수 있어요.</li>
    <li>불쾌하거나 부적절한 게시물을 올리거나 다른 이용자를 괴롭히는 이용자는 이용약관에 따라 게시물 삭제와 이용 정지 조치를 받아요.</li>
  </ul>

  <h2>계정과 개인정보</h2>
  <ul>
    <li>회원 탈퇴와 데이터 삭제: <a href="/account-deletion/">계정 삭제 안내</a></li>
    <li><a href="/privacy">개인정보 처리방침</a> · <a href="/terms">이용약관</a></li>
  </ul>

  <h2>학교 공지 수집(HongikOnBot)</h2>
  <p>홍익온은 학교·학과 홈페이지에 공개된 공지 목록을 한 시간에 한 번 <code>HongikOnBot/1.0</code> 이라는 이름으로 읽어 와 앱에서 원문 링크와 함께 보여 줘요. 요청 사이에 간격을 두어 서버에 부담을 주지 않도록 하고 있어요. 수집을 원하지 않거나 문제가 있으면 ${mail('[HongikOnBot] 문의')}로 알려 주세요. 확인 후 바로 조치할게요.</p>`,
    { description: '홍익온 고객 지원: 문의 방법, 신고·차단, 계정 삭제 안내' },
  )
}

/** /account-deletion/ — Google Play 데이터 보안 양식의 "계정 삭제 URL". 내용은 PRIVACY_TEXT 3항과 맞춘다. */
export function accountDeletionPage() {
  return page(
    '홍익온 계정 삭제 안내',
    `  <div class="card">
    <p><strong>앱 이름</strong> 홍익온 (HONGIK ON)<br /><strong>개발자</strong> ${OPERATOR}<br /><strong>문의</strong> ${mail('[홍익온] 계정 삭제 요청')}</p>
  </div>

  <h2>앱에서 직접 삭제하기</h2>
  <ol>
    <li>홍익온 앱(또는 <a href="/">hongikon.com</a>)에 로그인해요.</li>
    <li>아래 탭에서 <strong>설정</strong>으로 들어가요.</li>
    <li><strong>설정 초기화</strong> 바로 아래 <strong>회원 탈퇴</strong>를 누르고, 확인 창에서 <strong>예, 탈퇴할게요</strong>를 눌러요.</li>
  </ol>
  <p>탈퇴는 바로 처리되고 되돌릴 수 없어요.</p>

  <h2>앱 없이 삭제 요청하기</h2>
  <p>앱을 지웠거나 로그인할 수 없으면 ${mail('[홍익온] 계정 삭제 요청')}로 메일을 보내 주세요. 메일에는 아래 내용을 적어 주세요.</p>
  <ul>
    <li>로그인 방법(카카오, Apple 또는 Google)</li>
    <li>앱 닉네임 또는 카카오·Apple·Google 닉네임</li>
    <li>본인 확인에 도움이 되는 정보(대략의 가입 시기, 올린 제보 제목 등)</li>
  </ul>
  <p>본인임을 확인한 뒤 지체 없이(늦어도 10일 안에) 계정을 삭제하고 결과를 메일로 알려 드려요.</p>

  <h2>삭제되는 정보</h2>
  <p>탈퇴하면 아래 정보를 지체 없이 삭제해요. 이용 정지 중에 탈퇴했거나 제보가 위반으로 삭제됐거나 게시판 글·댓글이 조치 또는 신고를 받은 적이 있는 회원은 재가입 확인에 필요한 기록을 서비스를 종료할 때까지 따로 보관해요(아래 표).</p>
  <ul>
    <li>회원 정보: 카카오 회원번호·닉네임, Apple 사용자 식별자·이름 또는 Google 계정 고유 식별자·이름(닉네임), 앱 닉네임</li>
    <li>학교 인증 정보: 학교 Google 계정의 아이디를 되돌릴 수 없게 변환한 대조값, 가린 주소, 인증 시각(이메일 주소 원문은 처음부터 저장하지 않아요)</li>
    <li>공개 중이 아닌(승인 대기·반려·숨김) 제보와 그 사진, 남긴 신고와 공감·관심·좋아요 기록</li>
    <li>게시판에서 남긴 공감</li>
    <li>커뮤니티 방문 기록</li>
    <li>구독한 게시판, 게시판별·분야별 알림 설정, 알림 키워드(소식·제보), 제보 알림 설정</li>
    <li>푸시 알림 토큰과 로그인 유지용 토큰</li>
  </ul>
  <p>카카오 로그인 회원은 카카오에 연결 끊기를, Apple 로그인 회원은 Apple에 토큰 폐기를 요청해 계정 연결도 해제해요. Google 로그인 회원과 학교 Google 계정은 운영팀이 Google의 토큰을 보관하지 않아 Google에 따로 해제를 요청하지 않고, 홍익온 서버의 정보만 삭제해요. Google 쪽에 남은 연결 기록은 본인의 Google 계정 설정에서 확인하고 지울 수 있어요.</p>
  <p>탈퇴하면 학교 Google 계정과의 연결도 풀려요. 다시 가입해 학생 게시판을 쓰려면 학교 인증을 다시 해야 해요.</p>

  <h2>삭제되지 않거나 일정 기간 남는 정보</h2>
  <table>
    <tr><th>정보</th><th>처리</th></tr>
    <tr><td>지도에 올라간 제보와 모든 댓글, 게시판에 올린 글</td><td>삭제하지 않고 작성자 계정과의 연결을 끊어 남겨요. 작성자는 "탈퇴한 와우"(게시판의 와우 글은 "와우", 별명 댓글은 그 별명)로 보여요. 다른 사람의 댓글·답글도 그대로 남고, 탈퇴 전에 지웠거나 숨겨진 글·댓글도 화면에 보이지 않는 상태로 보관해요. 제보 사진은 아래 '제보 사진' 기준을 따라요. 남기고 싶지 않으면 탈퇴 전에 직접 지워 주세요. 탈퇴한 뒤에는 위 이메일로 삭제를 요청할 수 있어요.</td></tr>
    <tr><td>이용 정지 중에 탈퇴했거나, 제보가 위반으로 삭제됐거나, 게시판 글·댓글이 운영진 조치로 숨겨지거나 삭제됐거나 운영진 확인 전 신고를 받은 회원의 기록(로그인 계정 종류와 회원 식별값을 되돌릴 수 없게 변환한 값, 탈퇴 일시, 정지 여부·사유·일시, 해당 제보·글·댓글의 요지)</td><td>이용 제한을 피하려는 재가입 같은 부정 이용을 막기 위해 다른 정보와 분리해 서비스가 끝날 때까지 보관한 뒤 삭제해요. 사진, 그 밖의 제보와 글·댓글, 닉네임·이메일, 위치, 학교 인증 정보는 보관하지 않아요.</td></tr>
    <tr><td>남는 게시물의 작성자 확인 기록(로그인 계정 종류, 암호화한 로그인 식별값, 회원 번호, 학교 인증 대조값·가린 주소, 게시물 번호, 탈퇴 일시)</td><td>분쟁·권리 침해·법령에 따른 요청에 대응하기 위해 분리해 서비스가 끝날 때까지 보관해요. 화면에는 표시하지 않아요.</td></tr>
    <tr><td>문의·제휴 제보</td><td>작성자와의 연결과 답변 받을 이메일, 붙인 사진은 지우고 내용만 남을 수 있어요. 삭제를 원하면 위 이메일로 요청해 주세요.</td></tr>
    <tr><td>물어보기 대화 기록</td><td>회원 계정과 연결하지 않고 저장해 탈퇴로는 지워지지 않고, 수집한 날부터 1년이 지나면 자동으로 삭제해요. 먼저 지우고 싶으면 질문 내용과 날짜를 위 이메일로 알려 주세요.</td></tr>
    <tr><td>학생 게시판 인기 검색어 집계용 기록(검색어, 회원 식별값, 검색 시각)</td><td>서버 메모리에만 두고, 마지막으로 검색한 때부터 24시간이 지나면 집계에서 빼고 지워요.</td></tr>
    <tr><td>서버 접속 기록(IP 주소, 접속 시각, 요청 주소 등. 요청 주소에 학생 게시판 검색어가 남을 수 있어요)</td><td>보안과 장애 대응을 위해 3개월 동안 보관한 뒤 자동으로 삭제해요.</td></tr>
    <tr><td>제보 사진</td><td>지도에 남는 제보와 함께 보관하고, 제보가 삭제되면 함께 삭제해요. 2026년 12월 23일 전에 올린 사진은 올린 날부터 30일이 지나면 삭제돼요.</td></tr>
    <tr><td>법령에 따라 보관해야 하는 정보</td><td>해당 법령이 정한 기간 동안 보관해요.</td></tr>
    <tr><td>기기에만 저장된 정보(북마크, 숨긴 사용자 목록, 학생 게시판 최근 검색어 목록, 둘러보기 설정)</td><td>운영팀에 전송되지 않아 서버에 없어요. 탈퇴한 기기에서는 그 계정으로 숨긴 사용자 목록을 함께 지우고, 나머지는 앱을 지우면 함께 지워져요(웹은 브라우저의 사이트 데이터를 지우면 돼요). 최근 검색어는 검색 화면에서 바로 지울 수도 있어요.</td></tr>
    <tr><td>앱의 Google 로그인 도구가 기기에 보관하는 계정 정보(이메일·이름 등, 앱에서 Google 로그인이나 학교 인증을 한 경우)</td><td>로그아웃하거나 탈퇴해도 기기에 남을 수 있어요. 운영팀은 기기에 보관된 이 정보를 따로 수집하지 않아요.</td></tr>
  </table>
  <p class="note">자세한 내용은 <a href="/privacy">개인정보 처리방침</a> 3항(보유 및 이용 기간)을 확인해 주세요.</p>`,
    { description: '홍익온(개발자: 홍익온 운영팀) 계정과 데이터 삭제 방법' },
  )
}

/** 라이선스 파일(LICENSE, LICENCE.md, COPYING 등)을 패키지 폴더에서 찾는다. */
function readLicenseFile(dir) {
  if (!dir || !existsSync(dir)) return null
  const name = readdirSync(dir).find((file) => /^(licen[sc]e|copying)(\.(md|txt|markdown))?$/i.test(file))
  return name ? readFileSync(join(dir, name), 'utf8').trim() : null
}

/**
 * `pnpm licenses list --prod --json` 으로 앱에 들어가는 패키지(dependencies, 전이 포함)의 라이선스를 모은다.
 * 개발 도구(devDependencies)는 앱에 들어가지 않아 뺀다.
 */
export function collectLicenses() {
  const raw = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const byLicense = JSON.parse(raw)
  const packages = []
  for (const [license, list] of Object.entries(byLicense)) {
    for (const pkg of list) {
      packages.push({
        name: pkg.name,
        versions: pkg.versions ?? [],
        license: pkg.license ?? license,
        author: pkg.author ?? '',
        homepage: pkg.homepage ?? '',
        text: readLicenseFile(pkg.paths?.[0]),
      })
    }
  }
  packages.sort((a, b) => a.name.localeCompare(b.name))
  return packages
}

/** /licenses/ — 앱에 포함된 오픈소스와 글꼴의 라이선스. */
export function licensesPage(packages, fonts) {
  const item = ({ name, versions, license, author, homepage, text }) => {
    const meta = [versions.join(', '), license].filter(Boolean).join(' · ')
    const link = /^https?:\/\//.test(homepage) ? `<p class="note"><a href="${escapeHtml(homepage)}" rel="noopener">${escapeHtml(homepage)}</a></p>` : ''
    const by = author ? `<p class="note">${escapeHtml(author)}</p>` : ''
    const body = text ? `<pre>${escapeHtml(text)}</pre>` : `<p class="note">라이선스: ${escapeHtml(license)}</p>`
    return `  <details><summary>${escapeHtml(name)} <small>${escapeHtml(meta)}</small></summary>${by}${link}${body}</details>`
  }
  return page(
    '오픈소스 라이선스',
    `  <p>홍익온 앱과 웹에는 아래 오픈소스 소프트웨어와 글꼴이 포함돼 있어요. 각 항목을 누르면 라이선스 전문을 볼 수 있어요.</p>
  <h2>글꼴</h2>
${fonts.map(item).join('\n')}
  <h2>소프트웨어 (${packages.length}개)</h2>
${packages.map(item).join('\n')}
  <p class="note">이 목록은 앱을 빌드할 때 패키지 정보에서 자동으로 만들어요.</p>`,
    { description: '홍익온에 포함된 오픈소스 소프트웨어와 글꼴의 라이선스' },
  )
}

/**
 * /app/ — 앱 받기 안내(공유·포스터 QR 용 주소 하나). 접속한 기기의 스토어를 위에 크게, 다른 스토어는 아래 작게.
 * PC 에서는 두 버튼을 나란히 두고 휴대폰으로 찍을 QR(public/app-qr.svg)을 보여 준다.
 * 스토어로 자동 이동하지 않는다 — 카카오톡·인스타그램 등 인앱 브라우저가 자동 이동을 막거나 엉뚱하게 처리한다.
 * QR 은 https://hongikon.com/app 고정이라 한 번 만들어 커밋했다(qrcode 패키지, margin 0, 색 #05014A).
 */
export function appDownloadPage({ appStoreUrl, playStoreUrl, unofficialNotice }) {
  const [noticeHead, ...noticeTail] = unofficialNotice.split(', ')
  const notice = noticeTail.length
    ? `${escapeHtml(noticeHead)},<br />${escapeHtml(noticeTail.join(', '))}`
    : escapeHtml(unofficialNotice)
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>앱 받기 | 홍익온</title>
<meta name="description" content="홍익온 앱을 App Store와 Google Play에서 받을 수 있어요." />
<link rel="icon" type="image/png" href="/favicon.png" />
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: #111; font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif; }
  main { max-width: 420px; margin: 0 auto; padding: 56px 20px 40px; min-height: 100vh; display: flex; flex-direction: column; }
  .hero { text-align: center; }
  .hero img { width: 88px; height: 88px; border-radius: 20px; box-shadow: 0 4px 16px rgba(5,1,74,.12); }
  .hero h1 { font-size: 26px; margin: 18px 0 8px; color: #05014A; }
  .hero p { margin: 0; font-size: 15px; line-height: 1.6; color: #666; word-break: keep-all; }
  .stores { display: flex; flex-direction: column; gap: 12px; margin-top: 36px; }
  .store { display: flex; align-items: center; gap: 12px; height: 60px; padding: 0 20px; border-radius: 14px;
           text-decoration: none; border: 1.5px solid #E8E8E8; color: #111; background: #fff; }
  .store svg { width: 26px; height: 26px; flex: none; }
  .store .t { display: flex; flex-direction: column; line-height: 1.2; }
  .store small { font-size: 11.5px; color: #666; }
  .store b { font-size: 17px; white-space: nowrap; }
  .store.main { height: 68px; background: #05014A; border-color: #05014A; color: #fff; }
  .store.main small { color: rgba(255,255,255,.75); }
  .store.main .apple path { fill: #fff; }
  .store.sub { height: 52px; }
  .store.sub b { font-size: 15px; }
  .qr { display: none; margin-top: 32px; text-align: center; }
  .qr .box { display: inline-block; padding: 14px; border: 1.5px solid #E8E8E8; border-radius: 14px; }
  .qr img { width: 140px; height: 140px; display: block; }
  .qr p { margin: 10px 0 0; font-size: 13px; color: #666; }
  body.pc .qr { display: block; }
  body.pc main { max-width: 540px; }
  body.pc .stores { flex-direction: row; }
  body.pc .store { flex: 1; padding: 0 16px; }
  body.pc .store b { font-size: 15px; }
  footer { margin-top: auto; padding-top: 40px; text-align: center; font-size: 12px; color: #888; line-height: 1.7; word-break: keep-all; }
  footer .notice { display: block; margin-bottom: 6px; text-wrap: balance; }
  footer a { color: #05014A; }
</style>
</head>
<body>
<main>
  <section class="hero">
    <img src="/apple-touch-icon.png" alt="" />
    <h1>홍익온</h1>
    <p>학교 공지 알림, 캠퍼스 지도, 학식까지<br />홍익대 생활을 한 곳에서</p>
  </section>
  <section class="stores">
    <a class="store" id="ios" href="${escapeHtml(appStoreUrl)}">
      <svg class="apple" viewBox="0 0 24 24" aria-hidden="true"><path fill="#111" d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.75.73 1.05 1.6 2.23 2.73 2.19 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.3-3.5zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22z"/></svg>
      <span class="t"><small>iPhone</small><b>App Store에서 받기</b></span>
    </a>
    <a class="store" id="android" href="${escapeHtml(playStoreUrl)}">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#00D7FE" d="M3.6 2.2c-.2.2-.3.6-.3 1v17.6c0 .4.1.8.3 1l9.7-9.8z"/>
        <path fill="#FFCE00" d="M16.5 15.2 13.3 12l3.2-3.2 3.8 2.2c1.1.6 1.1 1.6 0 2.2z"/>
        <path fill="#FF3A44" d="M16.5 15.2 13.3 12l-9.7 9.8c.4.4 1 .4 1.7 0z"/>
        <path fill="#00F076" d="M16.5 8.8 5.3 2.2c-.7-.4-1.3-.4-1.7 0l9.7 9.8z"/>
      </svg>
      <span class="t"><small>Android</small><b>Google Play에서 받기</b></span>
    </a>
  </section>
  <section class="qr">
    <div class="box"><img src="/app-qr.svg" alt="hongikon.com/app QR 코드" /></div>
    <p>휴대폰 카메라로 찍으면 바로 받을 수 있어요</p>
  </section>
  <footer>
    <span class="notice">${notice}</span>
    <a href="/">웹에서 바로 쓰기</a>
  </footer>
  <!-- 방문 수(숫자만, 누가 왔는지는 남기지 않음 — hongikon-be PromoVisitController). 자바스크립트 없이 이미지 요청으로 센다. -->
  <img src="/api/promo/app/seen" alt="" width="1" height="1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" />
</main>
<script>
  // 기기에 맞는 스토어를 위로 크게. 그 밖(PC·태블릿 등)은 두 버튼을 나란히 + QR.
  (function () {
    var ua = navigator.userAgent
    var os = /iPhone|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc'
    if (os === 'pc') { document.body.classList.add('pc'); return }
    var main = document.getElementById(os)
    var sub = document.getElementById(os === 'ios' ? 'android' : 'ios')
    main.classList.add('main'); sub.classList.add('sub')
    main.parentNode.insertBefore(main, main.parentNode.firstChild)
  })()
</script>
</body>
</html>
`
}

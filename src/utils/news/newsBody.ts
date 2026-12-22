/**
 * 크롤러가 가져온 공지 본문은 줄바꿈이 전부 공백으로 뭉개져 한 줄로 온다
 * (예: "… 신청 부탁드립니다. ∎ 프로그램명: … ∎ 장소: … 1. 신청 방법 - 기간: …").
 * 원문에 남아 있는 표시(■·◆·∎·※·"-"·"1."·"가." 등)를 기준으로 줄을 다시 나눠 읽기 쉬운 덩어리로 바꾼다.
 * 원문 글자는 고치거나 지우지 않는다 — 줄을 나누고, 중복 기호만 정리한다.
 */

export type NewsBlock =
  | { type: 'paragraph'; text: string }
  /** "1. 프로그램 상세 내용", "가. 등록 기간" 처럼 번호로 시작하는 소제목 줄. */
  | { type: 'heading'; marker: string; text: string }
  /**
   * 기호(■·◆·∎·- 등)로 시작하는 항목. "접수기한 : 10/19" 꼴이면 label 로 나눠 굵게 보여 준다.
   * marker 가 있으면(가.·나.·①) 점 대신 그 표시를 앞에 둔다.
   */
  | { type: 'bullet'; label?: string; text: string; depth: 0 | 1; marker?: string }
  /** ※·* 로 시작하는 주의 문구. */
  | { type: 'note'; text: string }

/**
 * 항목 기호. 원문마다 제각각이라 넓게 받는다. 화살표(▶·➤ 등)는 "클래스넷 ➤ 상담/설문" 같은 메뉴 경로나
 * "신청하기▶▶" 처럼 문장 안에 쓰여 줄을 나누지 않는다.
 */
const BULLET_CHARS = '■□▣▪▫∎◆◇●○◎•★☆✔✓❖'
const NOTE_CHARS = '※'
const BULLET_RE = new RegExp(`[${BULLET_CHARS}]+`, 'g')

/** 번호 바로 앞에 이 낱말이 오면("붙임 1." "별첨: 2)") 그 낱말은 번호 목록의 이름표로 보고 따로 한 줄로 둔다. */
const ATTACHMENT_LABEL_RE = /(?:붙임|별첨|첨부|별지|별표|서식|참고|참조)\s*[:：]?\s*$/

const KOREAN_ORDER = '가나다라마바사아자차카타파하'

/** 줄을 나눌 자리에 넣는 표시. 본문에 나올 리 없는 문자. */
const BREAK = '\u0000'

/** 번호 목록 하나(1. 2. 3. / 1) 2) 3) / 가. 나. 다.)의 후보 표시. */
type OrdinalCandidate = { start: number; end: number; marker: string; n: number }

/**
 * 문장 속 번호("공지를 참고하여 2. 이후…")를 소제목으로 오인하지 않도록, 번호를 하나씩 보지 않고 순서로 판단한다.
 *  - 앞 번호 다음 번호(n+1, 빠진 번호 하나까지 n+2)면 목록의 이어지는 항목이다.
 *  - 1(가)은 새 목록의 시작이다. 문장이 끝난 뒤·기호 뒤에 오거나, 뒤에 2(나)가 이어질 때만 인정한다.
 *  - 그 밖의 번호는 문장 속 숫자로 보고 건드리지 않는다.
 */
function breakAtOrdinals(s: string, re: RegExp, ordinalOf: (marker: string) => number): string {
  const cands: OrdinalCandidate[] = []
  for (const m of s.matchAll(re)) {
    const start = (m.index ?? 0) + m[1].length
    cands.push({ start, end: (m.index ?? 0) + m[0].length, marker: m[2], n: ordinalOf(m[2]) })
  }
  const accepted: OrdinalCandidate[] = []
  let prev = 0
  cands.forEach((c, i) => {
    let ok = false
    if (prev > 0 && c.n > prev && c.n <= prev + 2) ok = true
    else if (c.n === 1) {
      ok =
        startsLine(s, c.start) ||
        followsShortHeading(s, c.start) ||
        cands.slice(i + 1).some((x) => x.n === 2 && x.start - c.end <= 600)
    }
    if (!ok) return
    accepted.push(c)
    prev = c.n
  })
  if (accepted.length === 0) return s

  let out = ''
  let cursor = 0
  for (const c of accepted) {
    const label = c.n === 1 ? ATTACHMENT_LABEL_RE.exec(s.slice(0, c.start)) : null
    if (label && label.index >= cursor) {
      // "…1269)붙임 1. 서류 1부. 2. …" → "붙임" 을 따로 한 줄로 두고 그 아래에 번호를 나열한다.
      out += s.slice(cursor, label.index).trimEnd() + BREAK + label[0].trim() + BREAK + c.marker + ' '
    } else {
      out += s.slice(cursor, c.start).trimEnd() + BREAK + c.marker + ' '
    }
    cursor = c.end
  }
  return out + s.slice(cursor)
}

/** "1. 일정 가. 원서 접수" 처럼 짧은 번호 소제목 줄 바로 뒤에 붙은 첫 하위 항목인가("붙임 1." 같은 이름표 뒤는 제외). */
function followsShortHeading(s: string, pos: number): boolean {
  const before = s.slice(0, pos)
  const seg = before.slice(before.lastIndexOf(BREAK) + 1).trim()
  if (seg.length === 0 || seg.length > 40 || ATTACHMENT_LABEL_RE.test(seg)) return false
  return new RegExp(`^(?:(?:[1-9]|1\\d|20)[.)]|[가나다라마바사아자차카타파하]\\.|[①-⑳]|[${BULLET_CHARS}])\\s*\\S`).test(seg)
}

/** 이 자리가 줄머리처럼 보이는가: 글 맨 앞, 이미 나눈 줄 뒤, 항목 기호 뒤, 또는 문장·콜론 끝 뒤. */
function startsLine(s: string, pos: number): boolean {
  const before = s.slice(0, pos).trimEnd()
  if (before === '') return true
  if (before.endsWith(BREAK)) return true
  return new RegExp(`[.!?:：*${BULLET_CHARS}${NOTE_CHARS}]$`).test(before)
}

function insertBreaks(raw: string): string {
  let s = raw.replace(/\r\n?/g, '\n').replace(/[ \t ]+/g, ' ')
  // 원래 줄바꿈이 살아 있는 본문은 그대로 줄로 쓴다.
  s = s.replace(/\n+/g, BREAK)
  // 같은 기호가 겹친 것(∎∎∎)은 하나로.
  s = s.replace(BULLET_RE, (m) => m[0])
  // 기호 앞에서 줄을 나눈다(문장 중간 기호라도 원문에선 거의 줄머리였다).
  s = s.replace(new RegExp(`\\s*([${BULLET_CHARS}${NOTE_CHARS}])\\s*`, 'g'), `${BREAK}$1 `)
  // "* 문구" 주의 줄(앞이 공백이고 뒤가 공백인 별표).
  s = s.replace(/(^|\s)\*\s+(?=\S)/g, `${BREAK}* `)
  // " - 항목": 앞뒤가 공백인 하이픈. 숫자 사이(10:00 - 12:00)는 그대로 둔다.
  s = s.replace(/\s+-\s+(?=[^\d\s])/g, `${BREAK}- `)
  // 문장 끝에 홀로 남은 "-"(원문 표의 빈칸 흔적)는 지운다.
  s = s.replace(/\s+-\s*$/g, '')
  // " 1. 제목" / " 2) 제목" / " 가. 제목" / "① 제목": 번호 순서를 보고 소제목 자리만 줄을 나눈다(breakAtOrdinals).
  // 번호 1~20. "1." 뒤는 숫자가 아닌 글자이거나 연도(2027년)여야 한다(날짜 "2026. 11. 27." 은 제외).
  // "1)" 은 날짜에 쓰지 않으므로 뒤에 숫자가 와도 후보다. 여기서 빠지면 뒤의 2) 3) 까지 목록으로 인정되지 않는다.
  s = breakAtOrdinals(s, /(^|\s)((?:[1-9]|1\d|20)\.)\s+(?=[^\d\s]|(?:19|20)\d{2}\s*(?:년|학년도))/g, (m) => parseInt(m, 10))
  s = breakAtOrdinals(s, /(^|\s)((?:[1-9]|1\d|20)\))\s+(?=\S)/g, (m) => parseInt(m, 10))
  s = s.replace(/\s*([①-⑳])\s*/g, `${BREAK}$1 `)
  s = breakAtOrdinals(s, /(^|\s)([가나다라마바사아자차카타파하]\.)\s+(?=\S)/g, (m) => KOREAN_ORDER.indexOf(m[0]) + 1)
  return s
}

/** "접수기한 : ~10/19" → label/text. 라벨은 짧은 명사구일 때만(문장 속 콜론은 건드리지 않는다). */
function splitLabel(text: string): { label?: string; text: string } {
  const m = /^([^:：]{1,20}?)\s*[:：]\s*(.+)$/.exec(text)
  if (!m) return { text }
  const label = m[1].trim()
  // 시간(10:00)·URL(https:)·문장이 라벨로 잡히지 않게.
  if (/\d$/.test(label) || /https?$/i.test(label) || /[.!?]$/.test(label) || label.split(' ').length > 5) return { text }
  return { label, text: m[2].trim() }
}

export function formatNewsBody(raw: string): NewsBlock[] {
  if (!raw || !raw.trim()) return []
  const lines = insertBreaks(raw.trim())
    .split(BREAK)
    .map((line) => line.trim())
    // 기호만 남은 줄(∎·※·- 등)은 버린다.
    .filter((line) => line.length > 0 && !new RegExp(`^[-*※${BULLET_CHARS}\\s]+$`).test(line))

  const blocks: NewsBlock[] = []
  let inSection = false
  for (const line of lines) {
    // "가." "나." "①" 은 소제목 아래 하위 항목으로 둔다.
    const sub = /^([가나다라마바사아자차카타파하]\.|[①-⑳])\s+(.+)$/.exec(line)
    if (sub) {
      blocks.push({ type: 'bullet', marker: sub[1], ...splitLabel(sub[2]), depth: inSection ? 1 : 0 })
      continue
    }
    const heading = /^((?:[1-9]|1\d|20)[.)])\s+(.+)$/.exec(line)
    if (heading) {
      // "1. 문의: 02-…" 처럼 번호 줄이 짧은 값 항목이면 항목으로, 아니면 소제목으로.
      const body = heading[2]
      const kv = splitLabel(body)
      if (kv.label && body.length <= 60) {
        blocks.push({ type: 'bullet', label: `${heading[1]} ${kv.label}`, text: kv.text, depth: 0 })
      } else {
        blocks.push({ type: 'heading', marker: heading[1], text: body })
      }
      inSection = true
      continue
    }
    const note = /^(?:※|\*)\s*(.+)$/.exec(line)
    if (note) {
      blocks.push({ type: 'note', text: note[1] })
      continue
    }
    const bullet = new RegExp(`^([${BULLET_CHARS}]|-)\\s*(.+)$`).exec(line)
    if (bullet) {
      const kv = splitLabel(bullet[2])
      // "-" 항목은 번호 소제목 아래에 들여 쓴다.
      blocks.push({ type: 'bullet', ...kv, depth: bullet[1] === '-' && inSection ? 1 : 0 })
      continue
    }
    for (const chunk of splitLongParagraph(line)) blocks.push({ type: 'paragraph', text: chunk })
  }
  return blocks
}

/** 긴 안내 문단(150자 넘음)은 두 문장씩 끊어 문단을 나눈다. "…합니다. 이번 …" 처럼 문장 끝 + 공백에서만 끊는다. */
function splitLongParagraph(text: string): string[] {
  if (text.length <= 150) return [text]
  const sentences = text.split(/(?<=[다요죠까][.!?])\s+(?=\S)/)
  if (sentences.length <= 2) return [text]
  const out: string[] = []
  for (let i = 0; i < sentences.length; i += 2) out.push(sentences.slice(i, i + 2).join(' '))
  return out
}

/** 본문 속 링크·메일 주소를 눌러 열 수 있게 조각으로 나눈다. */
export type InlinePart = { kind: 'text'; text: string } | { kind: 'link'; text: string; url: string }

const LINK_RE = /(https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g

export function splitLinks(text: string): InlinePart[] {
  const parts: InlinePart[] = []
  let last = 0
  for (const m of text.matchAll(LINK_RE)) {
    const start = m.index ?? 0
    let raw = m[0]
    // 문장 끝 마침표·쉼표는 링크에서 뺀다.
    const trailing = /[.,;:]+$/.exec(raw)?.[0] ?? ''
    if (trailing) raw = raw.slice(0, -trailing.length)
    if (start > last) parts.push({ kind: 'text', text: text.slice(last, start) })
    const isMail = raw.includes('@') && !raw.startsWith('http')
    const url = isMail ? `mailto:${raw}` : raw.startsWith('www.') ? `https://${raw}` : raw
    parts.push({ kind: 'link', text: raw, url })
    last = start + raw.length
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) })
  return parts
}

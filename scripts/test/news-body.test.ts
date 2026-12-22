import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatNewsBody } from '../../src/utils/news/newsBody'

test('"붙임 1." 은 문장 속 표기라 소제목으로 쪼개지 않는다', () => {
  const blocks = formatNewsBody('* 자세한 내용은 붙임 1. 홍익챌린지 시행계획 파일 참조 바랍니다.')
  assert.deepEqual(blocks, [{ type: 'note', text: '자세한 내용은 붙임 1. 홍익챌린지 시행계획 파일 참조 바랍니다.' }])
})

test('"별첨: 2)" 처럼 콜론이 끼어도 쪼개지 않는다', () => {
  const blocks = formatNewsBody('자세한 사항은 별첨: 2) 신청서 양식을 확인하세요.')
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].type, 'paragraph')
})

test('문장 중간의 번호 소제목은 그대로 나눈다', () => {
  const blocks = formatNewsBody('신청 부탁드립니다. 1. 신청 방법 - 기간: 12/1 2. 문의처')
  const headings = blocks.filter((b) => b.type === 'heading')
  assert.equal(headings.length, 2)
  assert.deepEqual(headings.map((b) => (b as { marker: string }).marker), ['1.', '2.'])
})

test('홍익챌린지 공지 끝부분: 제출 서류와 문의처 다음에 붙임 문구가 한 줄로 남는다', () => {
  const raw =
    '5. 제출 서류 - 홍익챌린지 신청서 및 계획서(한글 및 PDF 파일 모두 제출) ' +
    '- 성적증명서(2026학년도 2학기 성적 포함) ' +
    '6. 제출 및 문의처 : sy0831@hongik.ac.kr(대학교육혁신사업단 박수연) ' +
    '* 자세한 내용은 붙임 1. 홍익챌린지 시행계획 파일 참조 바랍니다.'
  const blocks = formatNewsBody(raw)
  const last = blocks[blocks.length - 1]
  assert.deepEqual(last, { type: 'note', text: '자세한 내용은 붙임 1. 홍익챌린지 시행계획 파일 참조 바랍니다.' })
  assert.equal(blocks.some((b) => b.type === 'heading' && b.text.startsWith('홍익챌린지 시행계획')), false)
})

const headings = (text: string) =>
  formatNewsBody(text)
    .filter((b) => b.type === 'heading')
    .map((b) => (b.type === 'heading' ? b.marker : ''))

test('문장 속 번호("참고하여 2.")는 소제목으로 쪼개지 않는다', () => {
  const blocks = formatNewsBody('자세한 내용은 공지를 참고하여 2. 이후 절차에 따라 진행하시기 바랍니다.')
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].type, 'paragraph')
})

test('날짜 "2026. 12. 3." 뒤 숫자는 소제목이 아니다', () => {
  const blocks = formatNewsBody('접수기간은 2026. 11. 27. 부터 2026. 12. 3. 까지 입니다.')
  assert.equal(blocks.length, 1)
})

test('문장 끝 마침표가 없어도 번호가 1부터 이어지면 소제목이다(실제 공지: 학생창업장학금)', () => {
  const text =
    '신청해 주시기 바랍니다. 1. 수혜 자격조건 가. 재학 중인 학부생 나. 성적경고를 받지 않은 학생 다. 전액납부 대상자 ' +
    '라. 창업 관련 활동을 한 학생 마. 지급 가능함 ' +
    '2. 접수기간 : 2026년 12월 21일 ~ 12월 31일 3. 접수방법 가. 이메일 접수 : a@hongik.ac.kr 나. 파일형태 : PDF ' +
    '4. 문의처 가. 창업교육센터 Tel.02-320-3261 5. 제출서류 가. 재학증명서 나. 성적증명서'
  // "2. 접수기간 : …" 처럼 짧은 값 항목은 원래부터 굵은 라벨 항목으로 나오므로 소제목 목록에서는 빠진다.
  assert.deepEqual(headings(text), ['1.', '3.', '4.', '5.'])
  assert.ok(formatNewsBody(text).some((b) => b.type === 'bullet' && b.label === '2. 접수기간'))
})

test('붙임 항목이 여러 개면 "붙임" 을 따로 한 줄로 두고 번호를 나열한다', () => {
  const blocks = formatNewsBody('문의처: 교학팀(02-320-1269)붙임 1. 재입학원서 1부. 2. 변경 확인서 1부.')
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['paragraph', 'paragraph', 'heading', 'heading'],
  )
  assert.equal(blocks[1].type === 'paragraph' ? blocks[1].text : '', '붙임')
})

test('"1) 2) 3)" 로 이어지는 항목은 나눈다', () => {
  const blocks = formatNewsBody('수강신청 안내입니다. ※ 문의 1) 대체강좌 : 02-111 2) 맞춤형 강좌 : 02-222 3) 토익 관련 문의 : 02-333')
  assert.equal(blocks.filter((b) => b.type === 'heading' || b.type === 'bullet').length >= 3, true)
})

test('문장이 끝난 뒤 홀로 나온 "1." 은 소제목이다', () => {
  assert.deepEqual(headings('아래와 같이 안내합니다. 1. 신청 기간은 12월 말까지입니다.'), ['1.'])
})

test('첫 항목이 숫자(연도)로 시작해도 "1) 2) 3)" 목록을 나눈다(실제 공지: 선암장학재단)', () => {
  assert.deepEqual(headings('1. 선발 대상 1) 2027년에 3학년 1학기로 진학 예정인 학생 2) 전체 학년 성적이 3.5 이상인 학생 3) 학교 추천 학생'), ['1.', '1)', '2)', '3)'])
})

test('첫 항목이 연도로 시작하는 "1. 2. 3." 목록도 나눈다', () => {
  assert.deepEqual(headings('아래와 같이 안내합니다. 1. 2027년 1학기 선발 대상 안내입니다. 2. 신청 서류는 홈페이지에서 받습니다.'), ['1.', '2.'])
})

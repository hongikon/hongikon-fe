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

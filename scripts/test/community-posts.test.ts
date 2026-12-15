import { test } from 'node:test'
import assert from 'node:assert/strict'

import { countComments, formatPostTime, withoutHiddenComments } from '../../src/utils/community/posts'
import type { PostComment } from '../../src/apis/communityPosts'

const NOW = Date.parse('2026-12-01T03:00:00Z') // 한국 12월 1일 정오

test('formatPostTime: 일주일 안은 상대 시각', () => {
  assert.equal(formatPostTime('2026-12-01T02:59:40', NOW), '방금 전')
  assert.equal(formatPostTime('2026-12-01T02:48:00', NOW), '12분 전')
  assert.equal(formatPostTime('2026-11-30T23:00:00', NOW), '4시간 전')
  assert.equal(formatPostTime('2026-11-28T03:00:00', NOW), '3일 전')
})

test('formatPostTime: 오래된 글은 한국 날짜, 다른 해는 연도까지', () => {
  // UTC 11-02 16:00 = 한국 11-03 01:00
  assert.equal(formatPostTime('2026-11-02T16:00:00', NOW), '11월 3일')
  assert.equal(formatPostTime('2025-03-04T01:00:00', NOW), '25.03.04')
  assert.equal(formatPostTime('not-a-date', NOW), '')
})

const comment = (over: Partial<PostComment>): PostComment => ({
  id: 1,
  parentId: null,
  content: '내용',
  placeholder: null,
  authorName: '이름',
  authorOfficial: false,
  authorKey: null,
  isMine: false,
  byPostAuthor: false,
  createdAt: '2026-12-01T00:00:00',
  flaggedByMe: false,
  replies: [],
  ...over,
})

test('withoutHiddenComments: 숨긴 사람의 댓글과 그 아래 답글을 빼고, 익명은 남긴다', () => {
  const list = [
    comment({ id: 1, authorKey: 'bad', replies: [comment({ id: 2, parentId: 1, replies: null })] }),
    comment({ id: 3, authorKey: null, authorName: '익명1', replies: [comment({ id: 4, parentId: 3, authorKey: 'bad', replies: null })] }),
  ]
  const result = withoutHiddenComments(list, new Set(['bad']))
  assert.deepEqual(result.map((c) => c.id), [3])
  assert.deepEqual(result[0].replies?.map((r) => r.id), [])
  assert.equal(withoutHiddenComments(list, new Set()), list)
})

test('countComments: 자리 표시는 빼고 답글은 센다', () => {
  const list = [
    comment({ id: 1, placeholder: 'DELETED', content: null, replies: [comment({ id: 2, replies: null })] }),
    comment({ id: 3, replies: [] }),
  ]
  assert.equal(countComments(list), 2)
})

test('POST_MODERATED 알림은 커뮤니티 탭을 연다', async () => {
  const { notificationTarget } = await import('../../src/utils/settings/notificationRouting')
  assert.deepEqual(notificationTarget({ type: 'POST_MODERATED', postId: 3, status: 'HIDDEN' }), { kind: 'community' })
})

test('formatLiveRemaining: 분·시간·날짜', async () => {
  const { formatLiveRemaining } = await import('../../src/utils/community/home')
  const now = Date.parse('2026-12-05T03:00:00Z')
  assert.equal(formatLiveRemaining('2026-12-05T03:40:00', now), '40분 남음')
  assert.equal(formatLiveRemaining('2026-12-05T05:30:00', now), '2시간 남음')
  assert.equal(formatLiveRemaining('2026-12-07T10:00:00', now), '12월 7일까지')
  assert.equal(formatLiveRemaining('2026-12-05T02:00:00', now), '')
})

test('highlightParts: 대소문자 무시, 여러 번', async () => {
  const { highlightParts } = await import('../../src/utils/community/home')
  assert.deepEqual(highlightParts('Adobe 라이선스 adobe', 'ADOBE'), [
    { text: 'Adobe', hit: true },
    { text: ' 라이선스 ', hit: false },
    { text: 'adobe', hit: true },
  ])
  assert.deepEqual(highlightParts('글', ' '), [{ text: '글', hit: false }])
})

test('pushRecentSearch: 맨 앞으로, 중복 없이, 최대 개수', async () => {
  const { pushRecentSearch } = await import('../../src/utils/community/home')
  assert.deepEqual(pushRecentSearch(['a', 'b', 'c'], 'b', 3), ['b', 'a', 'c'])
  assert.deepEqual(pushRecentSearch(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b'])
})

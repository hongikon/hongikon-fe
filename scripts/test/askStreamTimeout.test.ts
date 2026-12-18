import { test } from 'node:test'
import assert from 'node:assert/strict'
import { streamAsk } from '../../src/apis/ask'

const never = () => new Promise<never>(() => {})
const run = async (fakeFetch: () => Promise<unknown>) => {
  const original = globalThis.fetch
  globalThis.fetch = fakeFetch as unknown as typeof fetch
  const stop = new AbortController()
  setTimeout(() => stop.abort(), 20)
  let guard: ReturnType<typeof setTimeout> | undefined
  try {
    await assert.rejects(
      Promise.race([
        streamAsk('q', [], { key: 'test' } as never, undefined, () => {}, stop.signal),
        new Promise((_, reject) => { guard = setTimeout(() => reject(new Error('still hanging')), 1000) }),
      ]),
      /ask stream aborted/,
    )
  } finally {
    clearTimeout(guard)
    globalThis.fetch = original
  }
}

test('흘려받기: fetch 가 abort 를 무시해도 끊긴다', () => run(never))

test('흘려받기: 본문 읽기가 abort 를 무시해도 끊긴다', () =>
  run(async () => ({ ok: true, body: { getReader: () => ({ read: never, cancel: async () => {} }) } })))

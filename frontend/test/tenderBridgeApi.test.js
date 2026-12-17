import assert from 'node:assert/strict'
import test from 'node:test'
import { searchDemoTenders } from '../src/api/tenderBridgeApi.js'

test('profile and manual searches use the existing public Param 2 endpoint', async () => {
  const originalFetch = globalThis.fetch
  let requestCount = 0
  globalThis.fetch = async (url, options) => {
    requestCount += 1
    assert.equal(url, '/api/demo/search')
    assert.equal(options.method, 'POST')
    assert.deepEqual(JSON.parse(options.body), {
      query: 'saved structured profile query',
      limit: 5,
    })
    await new Promise((resolve) => setTimeout(resolve, 5))
    return new Response(JSON.stringify({ results: [{ reference: 'GEM/seed/1' }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const [first, second] = await Promise.all([
      searchDemoTenders('saved structured profile query'),
      searchDemoTenders('saved structured profile query'),
    ])
    assert.equal(requestCount, 1)
    assert.deepEqual(first, second)
    assert.equal(first.results[0].reference, 'GEM/seed/1')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('search helper rejects an unreadable result shape', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ results: null }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

  try {
    await assert.rejects(
      searchDemoTenders('invalid result shape'),
      /invalid result list/i,
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

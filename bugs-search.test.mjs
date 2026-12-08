import test from 'node:test';
import assert from 'node:assert/strict';
import { openTrackSearch } from './bugs-search.mjs';

test('retries an aborted read-only search once', async () => {
  let attempts = 0;
  let ready = false;
  await openTrackSearch({
    goto: async () => { if (++attempts === 1) throw new Error('net::ERR_ABORTED'); },
    isClosed: () => false,
    waitForFunction: async () => { ready = true; },
  }, 'https://music.bugs.co.kr/search/track?q=She');
  assert.equal(attempts, 2);
  assert.equal(ready, true);
});

test('a closed browser is not retried or misreported as not-found', async () => {
  let attempts = 0;
  await assert.rejects(openTrackSearch({
    goto: async () => { attempts++; throw new Error('net::ERR_ABORTED'); },
    isClosed: () => true,
  }, 'url'), /ERR_ABORTED/);
  assert.equal(attempts, 1);
});

test('a missing search layout fails after a bounded retry', async () => {
  let attempts = 0;
  await assert.rejects(openTrackSearch({
    goto: async () => { attempts++; },
    isClosed: () => false,
    waitForFunction: async () => { throw new Error('Timeout waiting for search results'); },
  }, 'url'), /Timeout/);
  assert.equal(attempts, 2);
});

test('HTTP failures are not treated as empty results', async () => {
  await assert.rejects(openTrackSearch({
    goto: async () => ({ ok: () => false, status: () => 403 }),
    isClosed: () => false,
  }, 'url'), /HTTP 403/);
});

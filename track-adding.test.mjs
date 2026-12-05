import test from 'node:test';
import assert from 'node:assert/strict';
import { findBugsTrack } from './bugs-playlist.mjs';

const song = { title: 'Dancing Queen', artist: 'ABBA', playlistTitle: 'Test',
  playlistUrl: 'https://music.bugs.co.kr/user/library/myalbum/123' };

function mockPage({ rows, verificationFails = false }) {
  const calls = [];
  const page = {
    goto: async url => calls.push(['goto', url]),
    locator: () => ({
      evaluateAll: async () => rows,
      nth: () => ({ getByRole: () => ({ click: async () => calls.push(['open-menu']) }) }),
    }),
    getByRole: () => ({
      waitFor: async () => {},
      click: async () => calls.push(['submit']),
    }),
    waitForFunction: async (fn, id) => {
      calls.push(['verify', id]);
      if (verificationFails) throw new Error('timeout');
    },
  };
  return { page, calls };
}

const candidate = { title: song.title, artist: song.artist, index: 0, trackId: '42' };

test('only reports added after checking the target playlist for the selected ID', async () => {
  const { page, calls } = mockPage({ rows: [candidate] });
  const result = await findBugsTrack(page, song);
  assert.equal(result.status, 'added');
  assert.deepEqual(calls.slice(1), [['open-menu'], ['submit'], ['goto', song.playlistUrl], ['verify', '42']]);
});

test('unverified submission never reports success', async () => {
  const { page } = mockPage({ rows: [candidate], verificationFails: true });
  assert.equal((await findBugsTrack(page, song)).status, 'unconfirmed');
});

test('missing metadata and unmatched candidates do not submit', async () => {
  for (const [rows, status] of [[[], 'not-found'], [[{ ...candidate, trackId: undefined }], 'not-added']]) {
    const { page, calls } = mockPage({ rows });
    assert.equal((await findBugsTrack(page, song)).status, status);
    assert.equal(calls.some(([action]) => action === 'submit'), false);
  }
});

test('dry run never submits', async () => {
  const { page, calls } = mockPage({ rows: [candidate] });
  assert.equal((await findBugsTrack(page, song, { dryRun: true })).status, 'dry-run');
  assert.equal(calls.some(([action]) => action === 'submit'), false);
});

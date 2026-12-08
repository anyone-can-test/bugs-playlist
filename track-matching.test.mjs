import test from 'node:test';
import assert from 'node:assert/strict';
import { rankTrackCandidates } from './track-matching.mjs';

const song = { title: 'Dancing Queen', artist: 'ABBA' };
const track = (overrides = {}) => ({ ...song, album: 'Arrival', ...overrides });

test('matches Bugs Korean spellings for the reported broadcast tracks', () => {
  for (const [title, requested, actual] of [
    ['PALE BLUE EYES', 'OST / THE VELVET UNDERGROUND', 'The Velvet Underground(벨벳 언더그라운드)'],
    ['SHE', 'OST / ELVIS COSTELLO', 'Elvis Costello(엘비스 코스텔로)'],
    ['QUIZAS, QUIZAS, QUIZAS (PERHAPS, PERHAPS, PERHAPS)', 'NAT KING COLE', 'Nat King Cole(냇 킹 콜)'],
    ['SOMEWHERE ONLY WE KNOW', 'KEANE', 'Keane(킨)'],
    ['WALK LIKE AN EGYPTIAN', 'BANGLES', 'The Bangles(뱅글스)'],
  ]) {
    assert.equal(rankTrackCandidates({ title, artist: requested }, [{ title, artist: actual }]).length, 1);
  }
});

test('Korean spelling handling never ignores cover or featured artist credits', () => {
  for (const artist of ['Keane(커버)', 'Keane(킨), Other', 'Keane (Tribute)', 'Keane feat. Other']) {
    assert.deepEqual(rankTrackCandidates({ title: 'Somewhere Only We Know', artist: 'Keane' }, [
      { title: 'Somewhere Only We Know', artist },
    ]), []);
  }
});

test('matches separate title and artist fields, never other row text', () => {
  assert.deepEqual(rankTrackCandidates(song, [
    track({ title: 'Dancing Queen Medley' }),
    track({ artist: 'ABBA Tribute Band' }),
    track({ artist: 'Someone Else', album: 'ABBA' }),
    { label: 'Dancing Queen', text: 'Dancing Queen ABBA' },
  ]), []);
});

test('rejects karaoke and accompaniment even with matching title and artist', () => {
  for (const album of ['Karaoke', 'Instrumental', 'Backing Tracks', 'Sing-Along',
    'MR', 'Inst.', 'Off Vocal', 'Without Vocals', '노래방', '반주 음악', '카라오케',
    'Tribute', 'Cover Versions']) {
    assert.deepEqual(rankTrackCandidates(song, [track({ album })]), [], album);
  }
});

test('rejects forbidden versions even when the request includes them', () => {
  for (const suffix of ['(Karaoke)', '(Instrumental)', '(MR)', '(Inst.)']) {
    const requested = { ...song, title: `${song.title} ${suffix}` };
    assert.deepEqual(rankTrackCandidates(requested, [track(requested)]), []);
  }
});

test('prefers exact original over a remaster appearing earlier in search', () => {
  const result = rankTrackCandidates(song, [
    track({ title: 'Dancing Queen (2011 Remastered)' }), track(),
    track({ title: 'Dancing Queen (Live)' }),
    track({ title: 'Dancing Queen (Remix)' }),
    track({ title: 'Dancing Queen (Acoustic)' }),
  ]);
  assert.deepEqual(result.map(row => row.title), [song.title, 'Dancing Queen (2011 Remastered)']);
});

test('permits only mastering suffix differences', () => {
  for (const suffix of ['(Remastered)', '[2011 Remaster]', '- Remastered 2011']) {
    assert.equal(rankTrackCandidates(song, [track({ title: `${song.title} ${suffix}` })]).length, 1);
  }
});

test('normalizes case, punctuation and Korean without losing Korean letters', () => {
  assert.equal(rankTrackCandidates(song, [track({ title: 'DANCING QUEEN!', artist: 'abba' })]).length, 1);
  const korean = { title: '봄날', artist: '방탄소년단' };
  assert.equal(rankTrackCandidates(korean, [track(korean)]).length, 1);
  assert.deepEqual(rankTrackCandidates(korean, [track({ title: '가을날', artist: korean.artist })]), []);
});

test('requires complete artist identity including featured artists', () => {
  const requested = { ...song, artist: 'ABBA feat. Guest' };
  assert.deepEqual(rankTrackCandidates(requested, [track()]), []);
  assert.equal(rankTrackCandidates({ ...song, artist: 'OST / ABBA' }, [track()]).length, 1);
});

test('missing metadata fails closed and empty candidate lists are supported', () => {
  assert.deepEqual(rankTrackCandidates(song, []), []);
  assert.deepEqual(rankTrackCandidates({ title: '', artist: 'ABBA' }, [track()]), []);
  assert.deepEqual(rankTrackCandidates({ title: song.title, artist: '' }, [track()]), []);
  assert.deepEqual(rankTrackCandidates(song, [track({ artist: '' }), track({ title: '' })]), []);
});

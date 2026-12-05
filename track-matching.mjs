function normalize(value) {
  return String(value ?? '').normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '').normalize('NFC')
    .toLowerCase().replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

function artistKey(value) {
  return normalize(String(value ?? '').replace(/^\s*ost\s*[/|-]\s*/i, ''));
}

// Only mastering labels may differ; live, remix and other recording versions
// must match the requested title, just like any other part of the title.
function titleKey(value) {
  return normalize(String(value ?? '').replace(
    /\s*(?:\((?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?\)|\[(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?\]|[-–—]\s*(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?)\s*$/i,
    '',
  ));
}

const NON_ORIGINAL = /\b(?:karaoke|instrumental|backing\s+tracks?|accompaniment|sing\s*along|singalong|minus\s+one|no\s+vocals?|without\s+vocals?|off\s+vocals?|mr|inst|cover(?:s)?|tribute)\b|카라오케|가라오케|노래방|반주|보컬\s*제거|커버|인스트루멘탈/i;

export function rankTrackCandidates(song, rows) {
  const title = titleKey(song.title);
  const artist = artistKey(song.artist);
  if (!title || !artist) return [];
  return rows.filter(row => {
    if (!row.title?.trim() || !row.artist?.trim()) return false;
    if ([row.title, row.artist, row.album].some(value => NON_ORIGINAL.test(normalize(value)))) return false;
    return titleKey(row.title) === title && artistKey(row.artist) === artist;
  }).map(row => ({
    ...row,
    score: normalize(row.title) === normalize(song.title) ? 2 : 1,
  })).sort((a, b) => b.score - a.score);
}

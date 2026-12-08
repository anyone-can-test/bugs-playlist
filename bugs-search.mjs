// These functions are self-contained so Playwright can evaluate them in the page.
export function readTrackRows(elements) {
  return elements.map((row, index) => {
    const checkbox = row.querySelector('input[type="checkbox"]');
    if (!checkbox) return null;
    const titleLink = row.querySelector('.title a');
    const title = titleLink?.getAttribute('title')?.trim() || titleLink?.textContent.trim() || '';
    const artistLinks = [...row.querySelectorAll('.artist a')]
      .filter(link => /\/artist\/\d+/.test(link.getAttribute('href') ?? ''));
    const artist = [...new Set(artistLinks.map(link => link.getAttribute('title')?.trim()
      || link.textContent.trim()).filter(Boolean))].join(', ');
    const album = row.querySelector('.album')?.getAttribute('title')?.trim()
      || row.querySelector('.album')?.textContent.trim() || '';
    const infoHref = row.querySelector('a.trackInfo')?.getAttribute('href') ?? '';
    const trackId = row.getAttribute('trackid') || infoHref.match(/\/track\/(\d+)/)?.[1];
    return { index, title, artist, album, trackId };
  }).filter(Boolean);
}

export function searchReady() {
  return Boolean(document.querySelector('table.trackList tr[trackid], .noResultGuide'));
}

export function playlistContainsTrack(trackId) {
  return [...document.querySelectorAll('table.trackList tr[trackid]')]
    .some(row => row.getAttribute('trackid') === trackId);
}

export async function openTrackSearch(page, url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (response && !response.ok()) throw new Error(`Bugs search HTTP ${response.status()}`);
      await page.waitForFunction(searchReady, undefined, { timeout: 15_000 });
      return;
    } catch (error) {
      // Retry only read-only navigation, never a playlist write.
      if (attempt || page.isClosed() || !/ERR_ABORTED|ERR_CONNECTION_RESET|Timeout/i.test(error.message)) throw error;
    }
  }
}

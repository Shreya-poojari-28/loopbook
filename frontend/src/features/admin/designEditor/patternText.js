/** Small text helpers for the design editor: video times and pattern rows. */

/** Seconds from "134", "2:14" or "1:02:14"; null if it isn't a time. Mirrors the API. */
export function parseTime(input) {
  const value = String(input ?? '').trim();
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/);
  if (!match) return null;
  const [, h = '0', m, s] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** 134 → "2:14", 3734 → "1:02:14". */
export function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(Number(seconds))) return '';
  const total = Math.max(0, Math.floor(Number(seconds)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The 11-character id from a YouTube link or a bare id; null otherwise. Mirrors the API. */
export function parseYouTubeId(input) {
  const value = String(input ?? '').trim();
  if (!value) return null;
  if (YOUTUBE_ID.test(value)) return value;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, first, second] = url.pathname.split('/');
    if (first === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(first)) id = second;
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/**
 * The label after `previous`: "R3" → "R4", "Rnd 9" → "Rnd 10", "R4-6" → "R7".
 * With no previous row (or one without a number), "R{position}".
 */
export function nextRowLabel(previous, position) {
  const match = String(previous ?? '')
    .trim()
    .match(/^(.*?)(\d+)$/);
  if (!match) return `R${position}`;
  const [, prefix, number] = match;
  // "R4-6" → the prefix is "R4-": continue from the end of the range.
  const base = prefix.replace(/\d+\s*[-–]\s*$/, '');
  return `${base}${Number(number) + 1}`.slice(0, 20);
}

// "R1: …", "Rnd 4-6 …", "Row 3 - …" or a bare number with a mark: "2. …", "3) …".
// A bare number needs the mark, so "6 sc in magic ring" isn't read as row 6.
const LABEL =
  /^(?:((?:rnds?|rounds?|rows?|r)\s*\d+(?:\s*[-–]\s*\d+)?)(?:\s*[:.)–-]\s*|\s+)|(\d+(?:\s*[-–]\s*\d+)?)\s*[:.)]\s*)(.+)$/i;
const COUNT = /\s*[([]\s*(\d+)\s*(?:sts?|stitches)?\s*[)\]]\s*$/i;

/**
 * Rows from pasted text, one per line:
 *   "R1: 6 sc in magic ring (6)"   → { label: "R1", text: "6 sc in magic ring", stitchCount: "6" }
 *   "Rnd 4-6 sc around [24 sts]"   → label "Rnd 4-6", count "24"
 *   "2. inc x6"                    → label "R2"
 *   "sl st to join"                → label continues from the row before
 * `previous` is the label of the row the paste goes after.
 */
export function parseRows(text, previous = '', startPosition = 1) {
  const rows = [];
  let last = previous;
  for (const rawLine of String(text ?? '').split(/\r?\n/)) {
    let line = rawLine.trim().replace(/^[-*•]\s+/, '');
    if (!line) continue;

    let stitchCount = '';
    const count = line.match(COUNT);
    if (count) {
      stitchCount = count[1];
      line = line.slice(0, count.index).trim();
    }

    let label;
    const labelled = line.match(LABEL);
    if (labelled) {
      label = labelled[1] ? labelled[1].replace(/\s+/g, ' ') : `R${labelled[2].replace(/\s/g, '')}`;
      line = labelled[3].trim();
    } else {
      label = nextRowLabel(last, startPosition + rows.length);
    }
    if (!line) continue;

    rows.push({ label: label.slice(0, 20), text: line.slice(0, 500), stitchCount });
    last = label;
  }
  return rows;
}

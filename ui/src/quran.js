// Word-index exceptions follow Tilawa's Quran display adapter at the pinned upstream revision.
const mergedWords = { "2:181": 3, "8:6": 4, "13:37": 8 };
const attachedMark = /^[\u06D6-\u06DC\u06E9]{1,2}$/;
export const verseKey = ({ surah, ayah }) => `${surah}:${ayah}`;

export function indexQuran(verses) {
  const byVerse = new Map();
  const surahs = new Map();
  const words = [];

  for (const verse of verses) {
    const { surah, ayah, surah_name: name, text_uthmani: text } = verse;
    const key = verseKey(verse);
    const display = [];
    for (const token of text.replace(/\uFEFF/g, "").trim().split(/\s+/)) {
      if (!token || token === "\u06DE") continue;
      if (attachedMark.test(token) && display.length) display[display.length - 1] += ` ${token}`;
      else display.push(token);
    }
    if (ayah === 1 && surah !== 1 && surah !== 9 && display.length > 4) display.splice(0, 4);

    const start = words.length;
    const merged = mergedWords[key];
    const count = display.length + (merged ? 1 : 0);
    const entry = { key, surah, ayah, name, display, start, count };
    for (let word = 1; word <= count; word++) {
      const slot = merged && word > merged ? word - 2 : word - 1;
      words.push({ entry, slot, word });
    }
    byVerse.set(key, entry);
    surahs.set(surah, { surah, name, ayahs: ayah });
  }
  return { byVerse, surahs, words };
}

export function wordOffset(quran, ref) {
  const verse = quran.byVerse.get(verseKey(ref));
  if (!verse || !Number.isInteger(ref.word) || ref.word < 1 || ref.word > verse.count) return null;
  return verse.start + ref.word - 1;
}

// Position spans represent aligned evidence. Start a new segment on a tracking break or a large jump.
export function observedWords(quran, candidate, previous, timeMs) {
  const end = wordOffset(quran, candidate.word);
  const reportedStart = wordOffset(quran, candidate.span.start);
  if (end === null || reportedStart === null || reportedStart > end) return null;
  let start = reportedStart;
  const recentDistance = previous ? Math.max(3, Math.ceil((timeMs - previous.timeMs) / 85) + 2) : 0;
  if (previous && end === previous.end) return { words: [], end, timeMs: previous.timeMs };
  if (previous && end > previous.end && end - previous.end <= recentDistance) {
    start = Math.max(reportedStart, previous.end + 1);
  } else if ((previous && reportedStart <= previous.end && end > previous.end) || end - start >= 32) {
    start = end;
  }
  return { words: quran.words.slice(start, end + 1), end, timeMs };
}

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { indexQuran, observedWords, wordOffset } from "../src/quran.js";

const source = await readFile(new URL("../public/quran.json", import.meta.url), "utf8");
const quran = indexQuran(JSON.parse(source));
const at = (surah, ayah, word) => ({ surah, ayah, word });
const read = (start, end, previous = null, time = 1_000) =>
  observedWords(quran, { word: end, span: { start, end } }, previous, time);

test("aligns all 114 surahs and keeps a first verse separate from its prefixed basmala", () => {
  assert.equal(quran.surahs.size, 114);
  assert.equal(quran.byVerse.size, 6236);
  assert.equal(quran.byVerse.get("1:1").display.length, 4);
  assert.equal(quran.byVerse.get("36:1").display.length, 1);
  assert.equal(quran.byVerse.get("36:1").display[0], "يسٓ");
});

test("maps both halves of a merged reference word to its Uthmani display token", () => {
  const a = quran.words[wordOffset(quran, at(2, 181, 3))];
  const b = quran.words[wordOffset(quran, at(2, 181, 4))];
  assert.equal(a.slot, b.slot);
  assert.equal(a.entry.key, "2:181");
  assert.equal(wordOffset(quran, at(2, 181, 0)), null);
});

test("reveals only the portion through the last heard word and does not repeat it", () => {
  const first = read(at(36, 3, 1), at(36, 3, 2));
  assert.deepEqual(first.words.map((word) => word.word), [1, 2]);
  assert.deepEqual(read(at(36, 3, 1), at(36, 3, 2), first, 1_140).words, []);
  assert.deepEqual(read(at(36, 3, 1), at(36, 3, 3), first, 1_300).words.map((word) => word.word), [3]);
});

test("does not fill the gap of a large jump across verses", () => {
  const first = read(at(36, 3, 1), at(36, 3, 2));
  const jumped = read(at(36, 3, 1), at(36, 16, 2), first, 1_500);
  assert.deepEqual(jumped.words.map(({ entry, word }) => [entry.ayah, word]), [[16, 2]]);
});

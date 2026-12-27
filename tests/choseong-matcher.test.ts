import assert from "node:assert/strict";
import test from "node:test";
import {
  isChoseongSearchQuery,
  matchChoseongQuery,
  tokenizeQuery,
} from "../src/choseong-matcher.ts";

test("matches a title by consecutive initial consonants", () => {
  const match = matchChoseongQuery("ㅇㅅㄷㅇ", "옵시디언");
  assert.ok(match);
  assert.deepEqual(match.matches, [[0, 4]]);
  assert.ok(match.score > 0);
});

test("highlights only the matched syllables inside a longer path", () => {
  const text = "30-resources/옵시디언 팁";
  const match = matchChoseongQuery("ㅇㅅㄷㅇ", text);
  assert.ok(match);
  assert.deepEqual(match.matches, [[13, 17]]);
  assert.equal(text.slice(13, 17), "옵시디언");
});

test("does not treat batchim as a choseong match", () => {
  // 앗 has initial ㅇ and batchim ㅅ; a choseong query for ㅅ must not match it.
  assert.equal(matchChoseongQuery("ㅅ", "앗"), null);
  assert.equal(matchChoseongQuery("ㅇㅅ", "앗"), null);
});

test("matches initial consonants across words", () => {
  const text = "초성 검색";
  const match = matchChoseongQuery("ㅅㄱ", text);
  assert.ok(match);
  assert.deepEqual(match.matches, [
    [1, 2],
    [3, 4],
  ]);
  assert.equal(text.slice(1, 2), "성");
  assert.equal(text.slice(3, 4), "검");
});

test("supports mixed syllable and choseong queries", () => {
  const match = matchChoseongQuery("회ㅇ", "회의록");
  assert.ok(match);
  assert.deepEqual(match.matches, [[0, 2]]);
  assert.equal("회의록".slice(0, 2), "회의");
});

test("supports fully decomposed jamo typing in one syllable and across syllables", () => {
  const single = matchChoseongQuery("ㅇㅗㅂ", "옵");
  assert.ok(single);
  assert.deepEqual(single.matches, [[0, 1]]);

  const across = matchChoseongQuery("ㅇㅗㅂㅅㅣ", "옵시디언");
  assert.ok(across);
  assert.deepEqual(across.matches, [[0, 2]]);
});

test("matches NFD text and returns offsets into the original string", () => {
  const nfd = "옵시디언 팁".normalize("NFD");
  const match = matchChoseongQuery("ㅇㅅㄷㅇ", nfd);
  assert.ok(match);
  assert.deepEqual(match.matches, [[0, 10]]);
  assert.equal(nfd.slice(0, 10).normalize("NFC"), "옵시디언");
});

test("matches latin text case-insensitively", () => {
  const match = matchChoseongQuery("obs", "Obsidian");
  assert.ok(match);
  assert.deepEqual(match.matches, [[0, 3]]);
});

test("requires every whitespace-separated token to match in order", () => {
  assert.ok(matchChoseongQuery("회의 록", "회의록"));
  assert.ok(matchChoseongQuery("회의 ㅇㄱ", "회의 안건"));
  assert.equal(matchChoseongQuery("록 회의", "회의록"), null);
  assert.deepEqual(tokenizeQuery("  회의   ㅇㄱ "), [
    ["회", "의"],
    ["ㅇ", "ㄱ"],
  ]);
});

test("choseong tokens require consecutive syllable initials", () => {
  assert.equal(matchChoseongQuery("ㅇㅅㄷㅇ", "위성망의 핸드오버"), null);
  assert.equal(matchChoseongQuery("ㅇㅅㄷㅇ", "오늘 시원한 디저트 완성"), null);
  assert.ok(matchChoseongQuery("ㅇㅅㄷㅇ", "옵시디언"));
  assert.ok(matchChoseongQuery("ㅇㅅㄷㅇ", "옵시디언 볼트 웹 접근 도구"));
});

test("choseong runs ignore non-Hangul characters between syllables", () => {
  assert.ok(matchChoseongQuery("ㅅㄱ", "초성 검색"));
  assert.ok(matchChoseongQuery("ㅇㅅㄷㅇ", "LEO 옵시디언-팁"));
});

test("prefers the occurrence aligned with a word start", () => {
  const match = matchChoseongQuery("ㅎㄱ", "대한민국 한글");
  assert.ok(match);
  assert.deepEqual(match.matches, [[5, 7]]);
  assert.equal("대한민국 한글".slice(5, 7), "한글");
});

test("isChoseongSearchQuery accepts plain queries and rejects search syntax", () => {
  assert.equal(isChoseongSearchQuery("ㅇㅂㅅ"), true);
  assert.equal(isChoseongSearchQuery("회의 ㅇㄱ"), true);
  assert.equal(isChoseongSearchQuery("회의"), false);
  assert.equal(isChoseongSearchQuery(""), false);
  assert.equal(isChoseongSearchQuery("file:ㅇㅂㅅ"), false);
  assert.equal(isChoseongSearchQuery('"ㅇㅂㅅ"'), false);
  assert.equal(isChoseongSearchQuery("/ㅇㅂ/"), false);
  assert.equal(isChoseongSearchQuery("-ㅇㅂ"), false);
  assert.equal(isChoseongSearchQuery("회의 -ㅇㄱ"), false);
  assert.equal(isChoseongSearchQuery("path:회의 ㅇㄱ"), false);
});

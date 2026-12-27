import assert from "node:assert/strict";
import test from "node:test";
import {
  hasJamo,
  queryChars,
  toCompatJamo,
  toUnits,
} from "../src/hangul.ts";

test("toUnits decomposes precomposed syllables into jamo fields", () => {
  const units = toUnits("옵시디언");
  assert.equal(units.length, 4);
  assert.deepEqual(
    units.map((unit) => unit.cho),
    ["ㅇ", "ㅅ", "ㄷ", "ㅇ"],
  );
  assert.deepEqual(
    units.map((unit) => unit.jung),
    ["ㅗ", "ㅣ", "ㅣ", "ㅓ"],
  );
  assert.deepEqual(
    units.map((unit) => unit.jong),
    ["ㅂ", "", "", "ㄴ"],
  );
  assert.deepEqual(
    units.map((unit) => [unit.start, unit.end]),
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  );
});

test("toUnits groups decomposed NFD syllables and keeps original offsets", () => {
  const nfd = "옵시디언".normalize("NFD");
  assert.equal(nfd.length, 10);
  const units = toUnits(nfd);
  assert.equal(units.length, 4);
  assert.deepEqual(
    units.map((unit) => unit.char),
    ["옵", "시", "디", "언"],
  );
  assert.deepEqual(
    units.map((unit) => [unit.start, unit.end]),
    [
      [0, 3],
      [3, 5],
      [5, 7],
      [7, 10],
    ],
  );
  assert.equal(units[0].cho, "ㅇ");
  assert.equal(units[0].jong, "ㅂ");
});

test("toUnits keeps latin, digits and separators as individual units", () => {
  const units = toUnits("a1/한");
  assert.deepEqual(
    units.map((unit) => [unit.kind, unit.char]),
    [
      ["text", "a"],
      ["text", "1"],
      ["text", "/"],
      ["syllable", "한"],
    ],
  );
});

test("hasJamo detects choseong, vowels and decomposed jamo, not plain syllables", () => {
  assert.equal(hasJamo("ㅇㅅㄷㅇ"), true);
  assert.equal(hasJamo("ㅎㅇ"), true);
  assert.equal(hasJamo("옵ㅅ"), true);
  assert.equal(hasJamo("ㅇ".normalize("NFD")), true);
  assert.equal(hasJamo("옵시디언"), false);
  assert.equal(hasJamo("회의 123"), false);
  assert.equal(hasJamo(""), false);
});

test("queryChars normalizes compatibility and conjoining jamo", () => {
  assert.deepEqual(queryChars("ㅇㅂㅅ".normalize("NFD")), ["ㅇ", "ㅂ", "ㅅ"]);
  assert.deepEqual(queryChars("옵시"), ["옵", "시"]);
  assert.equal(toCompatJamo("\u1100"), "ㄱ");
  assert.equal(toCompatJamo("\u1161"), "ㅏ");
  assert.equal(toCompatJamo("\u11a8"), "ㄱ");
});

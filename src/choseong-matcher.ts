import {
  hasJamo,
  isConsonantJamo,
  toUnits,
  queryChars,
  type TextUnit,
} from "./hangul.ts";

export interface ChoseongMatch {
  score: number;
  /** Highlight ranges as [start, end) offsets in the original text. */
  matches: Array<[number, number]>;
}

interface TokenMatch {
  /** Ranges in unit indexes. */
  spans: Array<[number, number]>;
  score: number;
  nextUnit: number;
}

const WORD_CHAR = /[\p{L}\p{N}]/u;
const PLAIN_QUERY = /^[\p{L}\p{N}\s._-]+$/u;

function isWordStart(units: TextUnit[], index: number): boolean {
  if (index <= 0) {
    return true;
  }
  return !WORD_CHAR.test(units[index - 1].char);
}

function charsEqual(a: string, b: string): boolean {
  if (a === b) {
    return true;
  }
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * Returns how many query characters starting at queryIndex can be satisfied by
 * this single text unit, or 0 when the unit does not match.
 *
 * - A syllable query character only matches the same syllable.
 * - A consonant jamo matches the unit's choseong (initial consonant).
 * - Consecutive jamo (choseong + vowel + jongseong) may be consumed by the same
 *   syllable, so decomposed typing such as "ㅇㅗㅂ" matches "옵".
 */
function consumedAtUnit(
  token: string[],
  queryIndex: number,
  unit: TextUnit,
): number {
  const queryChar = token[queryIndex];

  if (unit.kind === "syllable") {
    if (queryChar === unit.char) {
      return 1;
    }
    if (!isConsonantJamo(queryChar) || queryChar !== unit.cho) {
      return 0;
    }
    let consumed = 1;
    if (queryIndex + 1 < token.length && token[queryIndex + 1] === unit.jung) {
      consumed = 2;
      if (
        queryIndex + 2 < token.length &&
        unit.jong !== "" &&
        token[queryIndex + 2] === unit.jong
      ) {
        consumed = 3;
      }
    }
    return consumed;
  }

  if (unit.kind === "jamo") {
    return charsEqual(queryChar, unit.char) ? 1 : 0;
  }

  return charsEqual(queryChar, unit.char) ? 1 : 0;
}

function scoreTokenMatch(
  units: TextUnit[],
  spans: Array<[number, number]>,
  firstUnit: number,
  lastUnit: number,
  skipped: number,
  matchedUnits: number,
  wordStarts: number,
): number {
  const spanLength = lastUnit - firstUnit + 1;
  let score = 0;
  score -= spans.length - 1;
  score -= skipped * 0.15;
  score -= (spanLength - matchedUnits) * 0.05;
  score -= firstUnit * 0.01;
  score -= units.length * 0.0001;
  if (isWordStart(units, firstUnit)) {
    score += 1;
  }
  if (matchedUnits > 1 && spans.length === 1) {
    score += 0.25;
  }
  if (matchedUnits > 1 && wordStarts === matchedUnits) {
    score += 0.25;
  }
  return score;
}

/**
 * Choseong-only tokens match a contiguous run of syllable initials, the
 * classic Korean initial-consonant search. Non-Hangul characters (spaces,
 * punctuation, latin text) do not break a run.
 */
function matchChoseongRunToken(
  token: string[],
  units: TextUnit[],
  startUnit: number,
): TokenMatch | null {
  const syllables: number[] = [];
  for (let unitIndex = startUnit; unitIndex < units.length; unitIndex += 1) {
    if (units[unitIndex].kind === "syllable") {
      syllables.push(unitIndex);
    }
  }

  let best: TokenMatch | null = null;
  for (let offset = 0; offset + token.length <= syllables.length; offset += 1) {
    let matched = true;
    for (let k = 0; k < token.length; k += 1) {
      if (units[syllables[offset + k]].cho !== token[k]) {
        matched = false;
        break;
      }
    }
    if (!matched) {
      continue;
    }

    const matchedUnits = syllables.slice(offset, offset + token.length);
    const spans: Array<[number, number]> = [];
    let wordStarts = 0;
    for (const unitIndex of matchedUnits) {
      const lastSpan = spans[spans.length - 1];
      if (lastSpan && lastSpan[1] === unitIndex) {
        lastSpan[1] = unitIndex + 1;
      } else {
        spans.push([unitIndex, unitIndex + 1]);
      }
      if (isWordStart(units, unitIndex)) {
        wordStarts += 1;
      }
    }
    const firstUnit = matchedUnits[0];
    const lastUnit = matchedUnits[matchedUnits.length - 1];
    const skipped = lastUnit - firstUnit + 1 - matchedUnits.length;
    const candidate: TokenMatch = {
      spans,
      score: scoreTokenMatch(
        units,
        spans,
        firstUnit,
        lastUnit,
        skipped,
        matchedUnits.length,
        wordStarts,
      ),
      nextUnit: lastUnit + 1,
    };
    if (!best || candidate.score > best.score) {
      best = candidate;
    }
  }
  return best;
}

function matchToken(
  token: string[],
  units: TextUnit[],
  startUnit: number,
): TokenMatch | null {
  if (token.every((char) => isConsonantJamo(char))) {
    return matchChoseongRunToken(token, units, startUnit);
  }

  let cursor = startUnit;
  let queryIndex = 0;
  let firstUnit = -1;
  let lastUnit = -1;
  let skipped = 0;
  let matchedUnits = 0;
  let wordStarts = 0;
  const spans: Array<[number, number]> = [];

  while (queryIndex < token.length) {
    let found = -1;
    let consumed = 0;
    for (let unitIndex = cursor; unitIndex < units.length; unitIndex += 1) {
      consumed = consumedAtUnit(token, queryIndex, units[unitIndex]);
      if (consumed > 0) {
        found = unitIndex;
        break;
      }
    }
    if (found < 0) {
      return null;
    }

    if (firstUnit < 0) {
      firstUnit = found;
    } else {
      skipped += found - cursor;
    }
    const lastSpan = spans[spans.length - 1];
    if (lastSpan && lastSpan[1] === found) {
      lastSpan[1] = found + 1;
    } else {
      spans.push([found, found + 1]);
    }
    if (isWordStart(units, found)) {
      wordStarts += 1;
    }
    matchedUnits += 1;
    lastUnit = found;
    queryIndex += consumed;
    cursor = found + 1;
  }

  const score = scoreTokenMatch(
    units,
    spans,
    firstUnit,
    lastUnit,
    skipped,
    matchedUnits,
    wordStarts,
  );
  return { spans, score, nextUnit: cursor };
}

export function tokenizeQuery(query: string): string[][] {
  const tokens: string[][] = [];
  let current: string[] = [];
  for (const char of queryChars(query)) {
    if (/\s/u.test(char)) {
      if (current.length > 0) {
        tokens.push(current);
        current = [];
      }
      continue;
    }
    current.push(char);
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

/**
 * Matches a query against text using choseong-aware fuzzy semantics.
 * Every whitespace-separated token must match, in order.
 */
export function matchChoseongQuery(
  query: string,
  text: string,
): ChoseongMatch | null {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) {
    return null;
  }
  const units = toUnits(text);
  if (units.length === 0) {
    return null;
  }

  let cursor = 0;
  let score = 0;
  const spans: Array<[number, number]> = [];

  for (const token of tokens) {
    const match = matchToken(token, units, cursor);
    if (!match) {
      return null;
    }
    score += match.score;
    cursor = match.nextUnit;
    for (const span of match.spans) {
      const previous = spans[spans.length - 1];
      if (previous && previous[1] === span[0]) {
        previous[1] = span[1];
      } else {
        spans.push([span[0], span[1]]);
      }
    }
  }

  const matches: Array<[number, number]> = [];
  for (const [startUnit, endUnit] of spans) {
    const start = units[startUnit].start;
    const end = units[endUnit - 1].end;
    const previous = matches[matches.length - 1];
    if (previous && previous[1] === start) {
      previous[1] = end;
    } else {
      matches.push([start, end]);
    }
  }

  return { score, matches };
}

/**
 * True when a global search query should be handled as a choseong query:
 * it contains jamo and does not use Obsidian search operators or syntax.
 */
export function isChoseongSearchQuery(query: string): boolean {
  const trimmed = query.trim();
  if (trimmed.length === 0) {
    return false;
  }
  if (!PLAIN_QUERY.test(trimmed)) {
    return false;
  }
  if (/(^|\s)-/u.test(trimmed)) {
    return false;
  }
  return hasJamo(trimmed);
}

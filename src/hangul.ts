export const CHOSEONG_JAMO = [
  "ㄱ",
  "ㄲ",
  "ㄴ",
  "ㄷ",
  "ㄸ",
  "ㄹ",
  "ㅁ",
  "ㅂ",
  "ㅃ",
  "ㅅ",
  "ㅆ",
  "ㅇ",
  "ㅈ",
  "ㅉ",
  "ㅊ",
  "ㅋ",
  "ㅌ",
  "ㅍ",
  "ㅎ",
];

export const JUNGSEONG_JAMO = [
  "ㅏ",
  "ㅐ",
  "ㅑ",
  "ㅒ",
  "ㅓ",
  "ㅔ",
  "ㅕ",
  "ㅖ",
  "ㅗ",
  "ㅘ",
  "ㅙ",
  "ㅚ",
  "ㅛ",
  "ㅜ",
  "ㅝ",
  "ㅞ",
  "ㅟ",
  "ㅠ",
  "ㅡ",
  "ㅢ",
  "ㅣ",
];

export const JONGSEONG_JAMO = [
  "",
  "ㄱ",
  "ㄲ",
  "ㄳ",
  "ㄴ",
  "ㄵ",
  "ㄶ",
  "ㄷ",
  "ㄹ",
  "ㄺ",
  "ㄻ",
  "ㄼ",
  "ㄽ",
  "ㄾ",
  "ㄿ",
  "ㅀ",
  "ㅁ",
  "ㅂ",
  "ㅄ",
  "ㅅ",
  "ㅆ",
  "ㅇ",
  "ㅈ",
  "ㅊ",
  "ㅋ",
  "ㅌ",
  "ㅍ",
  "ㅎ",
];

const SYLLABLE_FIRST = 0xac00;
const SYLLABLE_LAST = 0xd7a3;
const COMPAT_JAMO_FIRST = 0x3131;
const COMPAT_JAMO_LAST = 0x318e;
const CONJOINING_L_FIRST = 0x1100;
const CONJOINING_L_LAST = 0x1112;
const CONJOINING_V_FIRST = 0x1161;
const CONJOINING_V_LAST = 0x1175;
const CONJOINING_T_FIRST = 0x11a8;
const CONJOINING_T_LAST = 0x11c2;

const VOWEL_SET = new Set<string>(JUNGSEONG_JAMO);

export type TextUnitKind = "syllable" | "jamo" | "text";

/**
 * One logical character of a text, mapping back to its exact position in the
 * original string. On macOS filenames often arrive in NFD form, where a single
 * syllable spans two or three code points; grouping them keeps highlight ranges
 * and matching correct for both NFC and NFD input.
 */
export interface TextUnit {
  kind: TextUnitKind;
  /** Composed syllable, compatibility jamo, or the original character. */
  char: string;
  /** Start index in the original string. */
  start: number;
  /** End index (exclusive) in the original string. */
  end: number;
  cho: string | null;
  jung: string | null;
  jong: string | null;
}

function jamoUnit(text: string, index: number, char: string): TextUnit {
  return {
    kind: "jamo",
    char,
    start: index,
    end: index + 1,
    cho: null,
    jung: null,
    jong: null,
  };
}

export function toUnits(text: string): TextUnit[] {
  const units: TextUnit[] = [];
  let index = 0;

  while (index < text.length) {
    const code = text.charCodeAt(index);

    if (code >= SYLLABLE_FIRST && code <= SYLLABLE_LAST) {
      const offset = code - SYLLABLE_FIRST;
      units.push({
        kind: "syllable",
        char: text.charAt(index),
        start: index,
        end: index + 1,
        cho: CHOSEONG_JAMO[Math.floor(offset / 588)],
        jung: JUNGSEONG_JAMO[Math.floor((offset % 588) / 28)],
        jong: JONGSEONG_JAMO[offset % 28],
      });
      index += 1;
      continue;
    }

    if (code >= CONJOINING_L_FIRST && code <= CONJOINING_L_LAST) {
      const vowelCode = text.charCodeAt(index + 1);
      if (vowelCode >= CONJOINING_V_FIRST && vowelCode <= CONJOINING_V_LAST) {
        const choIndex = code - CONJOINING_L_FIRST;
        const jungIndex = vowelCode - CONJOINING_V_FIRST;
        let jongIndex = 0;
        let end = index + 2;
        const tailCode = text.charCodeAt(index + 2);
        if (tailCode >= CONJOINING_T_FIRST && tailCode <= CONJOINING_T_LAST) {
          jongIndex = tailCode - CONJOINING_T_FIRST + 1;
          end = index + 3;
        }
        const syllableCode =
          SYLLABLE_FIRST + (choIndex * 21 + jungIndex) * 28 + jongIndex;
        units.push({
          kind: "syllable",
          char: String.fromCharCode(syllableCode),
          start: index,
          end,
          cho: CHOSEONG_JAMO[choIndex],
          jung: JUNGSEONG_JAMO[jungIndex],
          jong: JONGSEONG_JAMO[jongIndex],
        });
        index = end;
        continue;
      }
    }

    if (code >= CONJOINING_V_FIRST && code <= CONJOINING_V_LAST) {
      units.push(jamoUnit(text, index, JUNGSEONG_JAMO[code - CONJOINING_V_FIRST]));
      index += 1;
      continue;
    }

    if (code >= CONJOINING_T_FIRST && code <= CONJOINING_T_LAST) {
      units.push(
        jamoUnit(text, index, JONGSEONG_JAMO[code - CONJOINING_T_FIRST + 1]),
      );
      index += 1;
      continue;
    }

    if (code >= COMPAT_JAMO_FIRST && code <= COMPAT_JAMO_LAST) {
      units.push(jamoUnit(text, index, text.charAt(index)));
      index += 1;
      continue;
    }

    const codePoint = text.codePointAt(index) ?? code;
    const char = String.fromCodePoint(codePoint);
    units.push({
      kind: "text",
      char,
      start: index,
      end: index + char.length,
      cho: null,
      jung: null,
      jong: null,
    });
    index += char.length;
  }

  return units;
}

export function isCompatJamo(char: string): boolean {
  if (char.length === 0) {
    return false;
  }
  const code = char.charCodeAt(0);
  return code >= COMPAT_JAMO_FIRST && code <= COMPAT_JAMO_LAST;
}

export function isVowelJamo(char: string): boolean {
  return VOWEL_SET.has(char);
}

export function isConsonantJamo(char: string): boolean {
  return isCompatJamo(char) && !isVowelJamo(char);
}

/** Maps a conjoining jamo (U+1100 block) to its compatibility jamo. */
export function toCompatJamo(char: string): string {
  const code = char.charCodeAt(0);
  if (char.length !== 1) {
    return char;
  }
  if (code >= CONJOINING_L_FIRST && code <= CONJOINING_L_LAST) {
    return CHOSEONG_JAMO[code - CONJOINING_L_FIRST];
  }
  if (code >= CONJOINING_V_FIRST && code <= CONJOINING_V_LAST) {
    return JUNGSEONG_JAMO[code - CONJOINING_V_FIRST];
  }
  if (code >= CONJOINING_T_FIRST && code <= CONJOINING_T_LAST) {
    return JONGSEONG_JAMO[code - CONJOINING_T_FIRST + 1];
  }
  return char;
}

/**
 * Characters of a query, normalized so that both precomposed syllables and
 * decomposed/normalization-form-agnostic jamo compare as compatibility jamo.
 */
export function queryChars(query: string): string[] {
  const chars: string[] = [];
  for (const char of query.normalize("NFC")) {
    chars.push(toCompatJamo(char));
  }
  return chars;
}

/** True when the text contains at least one Hangul jamo (choseong included). */
export function hasJamo(text: string): boolean {
  for (const char of text.normalize("NFC")) {
    if (isCompatJamo(toCompatJamo(char))) {
      return true;
    }
  }
  return false;
}

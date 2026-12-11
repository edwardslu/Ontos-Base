export interface CardTextMetrics {
  totalLength: number;
  longestTokenLength: number;
  longestSolidRunLength: number;
}

export interface StudyTextSegment {
  text: string;
  /** True when the segment belongs to a code identifier, path, flag, or keyword that must never get a synthetic hyphen. */
  noHyphen: boolean;
  /** True when a clean zero-width break opportunity (<wbr />) should follow this segment. */
  breakAfter?: boolean;
}

const CODE_SYNTAX_REGEX = /(::|->|=>|[/.:_\\()[\]{}<>#$@=;`*&|~^%+-])/;
const CAMEL_CASE_REGEX = /[a-z0-9][A-Z]/;
const DIGIT_LETTER_MIX_REGEX = /[A-Za-z]\d|\d[A-Za-z]/;
const ALL_CAPS_CODE_REGEX = /^[A-Z][A-Z0-9_]{3,}$/;
const PLAIN_PROSE_WORD_REGEX = /^[A-Za-z]+(?:['’][A-Za-z]+)?$/;

const CODE_DELIMITER_SPLIT = /(::|->|=>|[/.:_\\(\[{=,])/g;
const CODE_DELIMITER_EXACT = /^(::|->|=>|[/.:_\\(\[{=,])$/;

/**
 * Computes text metrics for a flashcard face or quiz prompt so the UI can
 * adaptively size typography and prevent horizontal clipping on narrow screens.
 */
export function analyzeCardText(text: string): CardTextMetrics {
  const normalized = text.trim();
  if (!normalized) {
    return { totalLength: 0, longestTokenLength: 0, longestSolidRunLength: 0 };
  }

  const tokens = normalized.split(/\s+/);
  let longestTokenLength = 0;
  let longestSolidRunLength = 0;

  for (const token of tokens) {
    if (token.length > longestTokenLength) {
      longestTokenLength = token.length;
    }
    const subRuns = token.split(/::|->|=>|[/._:\\-]/);
    for (const run of subRuns) {
      if (run.length > longestSolidRunLength) {
        longestSolidRunLength = run.length;
      }
    }
  }

  return {
    totalLength: normalized.length,
    longestTokenLength,
    longestSolidRunLength,
  };
}

/**
 * Dynamically selects responsive Tailwind font-size classes for a flashcard
 * based on both overall length and the longest unbroken token (such as Rust
 * paths, URLs, or long technical terms).
 */
export function getFlashcardTextSizeClass(text: string): string {
  const { totalLength, longestTokenLength } = analyzeCardText(text);

  if (totalLength > 340 || longestTokenLength >= 32) {
    return 'text-sm leading-relaxed sm:text-base';
  }
  if (totalLength > 210 || longestTokenLength >= 22) {
    return 'text-[15px] leading-relaxed sm:text-lg';
  }
  if (totalLength > 125 || longestTokenLength >= 17) {
    return 'text-base leading-relaxed sm:text-xl';
  }
  return 'text-lg leading-relaxed sm:text-xl';
}

/**
 * Strips leading/trailing sentence punctuation (quotes, question marks, commas)
 * while preserving internal code punctuation so prose words like "chemiosmosis?"
 * aren't misclassified as code, while `#[cfg(...)]?` or `foo()` still are.
 */
function stripEdgeSentencePunctuation(token: string): string {
  return token.replace(/^["'“‘]+|[?!,.;:"'”’]+$/g, '');
}

/**
 * Determines whether a whitespace-delimited token looks like a coding symbol,
 * path, flag, camelCase/snake_case identifier, constant, or keyword.
 * Code-like tokens MUST NEVER have synthetic "-" hyphens inserted when wrapping,
 * because a dash changes the literal syntax/meaning of code.
 */
export function isCodeLikeToken(token: string): boolean {
  const core = stripEdgeSentencePunctuation(token);
  if (!core) return false;

  if (CODE_SYNTAX_REGEX.test(core)) return true;
  if (CAMEL_CASE_REGEX.test(core)) return true;
  if (DIGIT_LETTER_MIX_REGEX.test(core)) return true;
  if (ALL_CAPS_CODE_REGEX.test(core)) return true;

  return !PLAIN_PROSE_WORD_REGEX.test(core);
}

/**
 * Inserts Unicode soft hyphens (\u00AD) ONLY into long plain natural-language
 * prose words (> threshold chars). Never call this on code-like tokens.
 */
export function hyphenateLongProseWord(word: string, threshold = 14): string {
  if (word.length <= threshold || isCodeLikeToken(word)) return word;

  const chunkSize = 8;
  const parts: string[] = [];
  let i = 0;
  while (i < word.length) {
    const remaining = word.length - i;
    if (remaining <= chunkSize + 3) {
      parts.push(word.slice(i));
      break;
    }
    parts.push(word.slice(i, i + chunkSize));
    i += chunkSize;
  }
  return parts.join('\u00AD');
}

/**
 * Splits a long code token into clean zero-width (<wbr />) segments at syntax
 * delimiters (::, ->, =>, /, ., _, (, [, {, =, ,) and camelCase boundaries,
 * WITHOUT ever inserting a synthetic hyphen.
 */
function splitCodeTokenIntoSegments(token: string): StudyTextSegment[] {
  const result: StudyTextSegment[] = [];
  const rawParts = token.split(CODE_DELIMITER_SPLIT);

  let current = '';
  for (const part of rawParts) {
    if (!part) continue;
    if (CODE_DELIMITER_EXACT.test(part)) {
      current += part;
      result.push({ text: current, noHyphen: true, breakAfter: true });
      current = '';
      continue;
    }

    // Split long camelCase runs cleanly without hyphens (e.g. Command|Extension|Builder)
    if (part.length > 14 && CAMEL_CASE_REGEX.test(part)) {
      const camelParts = part.replace(/([a-z0-9])([A-Z])/g, '$1\u200B$2').split('\u200B');
      for (let i = 0; i < camelParts.length; i++) {
        current += camelParts[i];
        const isLast = i === camelParts.length - 1;
        if (!isLast) {
          result.push({ text: current, noHyphen: true, breakAfter: true });
          current = '';
        }
      }
    } else {
      current += part;
    }
  }

  if (current) {
    result.push({ text: current, noHyphen: true, breakAfter: false });
  }

  return result;
}

/**
 * Prepares study text into renderable segments with strict code-vs-prose discipline:
 * - Code-like tokens (paths, functions, flags, camelCase/snake_case, keywords) are
 *   marked `noHyphen: true` (disabling CSS `hyphens: auto`) and broken cleanly using
 *   `<wbr />` opportunities at syntax delimiters and camelCase boundaries — NEVER adding
 *   a synthetic `-` dash that could alter code meaning.
 * - Normal short prose words (<= 14 chars) are returned untouched.
 * - Ultra-long natural-language prose words (> 14 chars, pure letters) receive soft
 *   hyphens (`\u00AD`) so narrow screens wrap them with a standard `-` hyphen.
 */
export function buildBreakableStudySegments(text: string): StudyTextSegment[] {
  if (!text) return [{ text: '', noHyphen: false }];

  const segments: StudyTextSegment[] = [];
  let proseBuffer = '';

  const flushProse = () => {
    if (proseBuffer) {
      segments.push({ text: proseBuffer, noHyphen: false, breakAfter: false });
      proseBuffer = '';
    }
  };

  const parts = text.split(/(\s+)/);
  for (const part of parts) {
    if (!part) continue;

    if (/^\s+$/.test(part)) {
      proseBuffer += part;
      continue;
    }

    if (isCodeLikeToken(part)) {
      flushProse();
      if (part.length > 14) {
        segments.push(...splitCodeTokenIntoSegments(part));
      } else {
        segments.push({ text: part, noHyphen: true, breakAfter: false });
      }
      continue;
    }

    proseBuffer += hyphenateLongProseWord(part, 14);
  }

  flushProse();
  return segments.length > 0 ? segments : [{ text: '', noHyphen: false }];
}

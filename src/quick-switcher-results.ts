import { hasJamo } from "./hangul.ts";
import { matchChoseongQuery } from "./choseong-matcher.ts";

export interface QuickSwitcherFileLike {
  path: string;
  name: string;
  basename: string;
  extension: string;
}

/**
 * Subset of the file-suggest modal fields Obsidian sets on the Quick Switcher
 * and other file pickers. They decide which files appear in the list.
 */
export interface FileSuggestOptions {
  shouldShowMarkdown?: boolean;
  shouldShowCanvas?: boolean;
  shouldShowImages?: boolean;
  shouldShowNonImageAttachments?: boolean;
  shouldShowAllTypes?: boolean;
  shouldShowAlias?: boolean;
  context?: string;
}

export interface SuggestionMatch {
  score: number;
  matches: Array<[number, number]>;
}

export type ChoseongSuggestion =
  | {
      type: "file";
      file: QuickSwitcherFileLike;
      match: SuggestionMatch;
      downranked?: boolean;
    }
  | {
      type: "alias";
      file: QuickSwitcherFileLike;
      alias: string;
      match: SuggestionMatch;
      downranked?: boolean;
    };

export interface ChoseongSuggestionDeps {
  options: FileSuggestOptions;
  aliasesOf?: (file: QuickSwitcherFileLike) => string[];
  isIgnored?: (path: string) => boolean;
  isAttachmentShown?: (extension: string) => boolean;
  matchAliases?: boolean;
}

export const IMAGE_EXTENSIONS = new Set([
  "bmp",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "svg",
  "webp",
  "avif",
]);

/** Display path used by the Quick Switcher: the path without a trailing .md. */
export function displayPath(file: QuickSwitcherFileLike): string {
  if (file.extension === "md" && file.path.endsWith(".md")) {
    return file.path.slice(0, -3);
  }
  return file.path;
}

export function isFileShown(
  file: QuickSwitcherFileLike,
  options: FileSuggestOptions,
  isAttachmentShown?: (extension: string) => boolean,
): boolean {
  const extension = file.extension.toLowerCase();
  if (extension === "md") {
    return options.shouldShowMarkdown !== false;
  }
  if (extension === "canvas") {
    return options.shouldShowCanvas !== false;
  }
  if (IMAGE_EXTENSIONS.has(extension)) {
    return options.shouldShowImages !== false;
  }
  if (options.shouldShowAllTypes) {
    return true;
  }
  if (options.shouldShowNonImageAttachments === false) {
    return false;
  }
  return isAttachmentShown ? isAttachmentShown(extension) : true;
}

function withDownrank(match: SuggestionMatch, ignored: boolean): SuggestionMatch {
  if (!ignored) {
    return { score: match.score, matches: match.matches };
  }
  return { score: match.score - 10, matches: match.matches };
}

export function compareSuggestions(
  a: ChoseongSuggestion,
  b: ChoseongSuggestion,
): number {
  const byScore = b.match.score - a.match.score;
  if (byScore !== 0) {
    return byScore;
  }
  return displayPath(a.file).localeCompare(displayPath(b.file), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

/**
 * Builds Quick Switcher suggestions for a query that contains Hangul jamo.
 * Matching follows the same file filters as Obsidian's own Quick Switcher
 * (markdown/canvas toggle, images, attachments, aliases) and returns items in
 * the shape the built-in modal renders: { type, file, alias?, match }.
 */
export function buildChoseongSuggestions(
  query: string,
  files: QuickSwitcherFileLike[],
  deps: ChoseongSuggestionDeps,
): ChoseongSuggestion[] {
  if (!hasJamo(query)) {
    return [];
  }
  const { options } = deps;
  const suggestions: ChoseongSuggestion[] = [];

  for (const file of files) {
    if (!isFileShown(file, options, deps.isAttachmentShown)) {
      continue;
    }
    const ignored = deps.isIgnored ? deps.isIgnored(file.path) : false;

    const fileMatch = matchChoseongQuery(query, displayPath(file));
    if (fileMatch) {
      suggestions.push({
        type: "file",
        file,
        match: withDownrank(fileMatch, ignored),
        ...(ignored ? { downranked: true } : {}),
      });
    }

    if (
      options.shouldShowAlias !== false &&
      deps.matchAliases !== false &&
      deps.aliasesOf
    ) {
      for (const alias of deps.aliasesOf(file)) {
        const aliasMatch = matchChoseongQuery(query, alias);
        if (!aliasMatch) {
          continue;
        }
        suggestions.push({
          type: "alias",
          file,
          alias,
          match: withDownrank(aliasMatch, ignored),
          ...(ignored ? { downranked: true } : {}),
        });
      }
    }
  }

  suggestions.sort(compareSuggestions);
  return suggestions;
}

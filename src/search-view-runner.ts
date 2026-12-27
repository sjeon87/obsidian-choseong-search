import { isChoseongSearchQuery, matchChoseongQuery } from "./choseong-matcher.ts";

export interface SearchFileLike {
  path: string;
  name: string;
  basename: string;
  extension: string;
}

export interface GlobalSearchMatch {
  file: SearchFileLike;
  matches: Array<[number, number]>;
  score: number;
}

export interface SearchResultItemLike {
  renderContentMatches?: () => void;
}

export interface SearchDomLike {
  emptyResults: () => void;
  addResult: (
    file: SearchFileLike,
    match: { filename: Array<[number, number]> },
    content: string,
  ) => SearchResultItemLike | undefined | null;
  setFocusedItem: (item: unknown) => void;
  stopLoader?: () => void;
}

export interface SearchInfoElLike {
  empty?: () => void;
  createDiv?: (options: { cls?: string; text?: string }) => unknown;
}

export interface SearchViewLike {
  app?: { workspace?: { requestSaveLayout?: () => void } };
  searchComponent?: { getValue?: () => string } | null;
  dom?: SearchDomLike;
  searchInfoEl?: SearchInfoElLike | null;
  infoEl?: { show?: () => void } | null;
  resultCountEl?: { setText?: (text: string) => void } | null;
  searchQuery?: unknown;
  stopSearch: () => void;
  requestSaveSearch?: () => void;
}

/** Global search matches note titles: basename for notes, full name otherwise. */
export function searchTargetOf(file: SearchFileLike): string {
  return file.extension === "md" ? file.basename : file.name;
}

export function buildGlobalSearchMatches(
  query: string,
  files: SearchFileLike[],
  isIgnored?: (path: string) => boolean,
): GlobalSearchMatch[] {
  if (!isChoseongSearchQuery(query)) {
    return [];
  }
  const results: GlobalSearchMatch[] = [];
  for (const file of files) {
    if (isIgnored?.(file.path)) {
      continue;
    }
    const match = matchChoseongQuery(query, searchTargetOf(file));
    if (!match) {
      continue;
    }
    results.push({ file, matches: match.matches, score: match.score });
  }
  results.sort((a, b) => {
    const byScore = b.score - a.score;
    if (byScore !== 0) {
      return byScore;
    }
    return a.file.path.localeCompare(b.file.path, undefined, { numeric: true });
  });
  return results;
}

export function formatResultCount(count: number, language: string): string {
  if (language.toLowerCase().startsWith("ko")) {
    return `${count}개 결과`;
  }
  return count === 1 ? "1 result" : `${count} results`;
}

/**
 * Renders choseong filename matches into Obsidian's search view using the
 * view's own result container, so sorting, collapsing, and click-to-open behave
 * exactly like native search results.
 */
export function runChoseongGlobalSearch(
  view: SearchViewLike,
  query: string,
  files: SearchFileLike[],
  isIgnored?: (path: string) => boolean,
  language = "",
): number {
  view.stopSearch();
  const dom = view.dom;
  if (!dom) {
    return 0;
  }
  dom.emptyResults();
  dom.stopLoader?.();
  dom.setFocusedItem(null);
  view.searchQuery = null;

  const searchInfoEl = view.searchInfoEl;
  if (searchInfoEl) {
    searchInfoEl.empty?.();
    searchInfoEl.createDiv?.({
      cls: "search-info",
      text: `Choseong filename match "${query.trim()}"`,
    });
  }

  const results = buildGlobalSearchMatches(query, files, isIgnored);
  for (const result of results) {
    const item = dom.addResult(result.file, { filename: result.matches }, "");
    item?.renderContentMatches?.();
  }

  view.infoEl?.show?.();
  view.resultCountEl?.setText?.(formatResultCount(results.length, language));
  view.app?.workspace?.requestSaveLayout?.();
  view.requestSaveSearch?.();
  return results.length;
}

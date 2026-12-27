import { around } from "monkey-around";
import { App } from "obsidian";
import { isChoseongSearchQuery } from "./choseong-matcher.ts";
import {
  runChoseongGlobalSearch,
  type SearchViewLike,
} from "./search-view-runner.ts";
import type { ChoseongSearchSettings } from "./settings.ts";

interface SearchView extends Omit<SearchViewLike, "searchComponent"> {
  startSearch: () => void;
  containerEl?: HTMLElement;
  searchComponent?: {
    getValue?: () => string;
    inputEl?: HTMLInputElement;
  } | null;
}

interface SearchViewPrototypeLike {
  startSearch: () => void;
}

interface SearchStartHandler {
  shouldHandle(view: SearchView): boolean;
  run(view: SearchView): void;
}

function createStartSearchFactories(handler: SearchStartHandler): {
  startSearch: (
    next: SearchViewPrototypeLike["startSearch"],
  ) => (this: SearchView) => void;
} {
  return {
    startSearch(next) {
      return function (this: SearchView): void {
        if (handler.shouldHandle(this)) {
          try {
            handler.run(this);
            return;
          } catch (error) {
            console.error("Choseong Search: search view matching failed", error);
          }
        }
        next.call(this);
      };
    },
  };
}

function isSearchView(value: unknown): value is SearchView {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<SearchView>;
  return (
    typeof candidate.startSearch === "function" &&
    typeof candidate.stopSearch === "function" &&
    "dom" in candidate &&
    "searchComponent" in candidate &&
    "containerEl" in candidate
  );
}

/**
 * Hooks the Search view so queries containing Hangul jamo are answered with
 * choseong filename matches rendered into the native results container.
 *
 * Obsidian binds its debounced startSearch in the view constructor, so input
 * events bypass any prototype patch. A capture-phase listener on the view
 * container intercepts those events before the search component sees them.
 * Programmatic paths (setQuery, state restore, Enter, match-case toggle) call
 * startSearch through the prototype and are covered by the prototype patch.
 */
export class SearchViewPatcher {
  private readonly uninstallers: Array<() => void> = [];
  private readonly patchedPrototypes = new WeakSet<object>();
  private readonly patchedViews = new WeakSet<object>();

  constructor(
    private readonly app: App,
    private readonly getSettings: () => ChoseongSearchSettings,
  ) {}

  install(): void {
    this.patchExistingViews();
  }

  uninstall(): void {
    while (this.uninstallers.length > 0) {
      this.uninstallers.pop()?.();
    }
  }

  patchExistingViews(): boolean {
    let patched = false;
    for (const leaf of this.app.workspace.getLeavesOfType("search")) {
      const view: unknown = leaf.view;
      if (!isSearchView(view)) {
        continue;
      }
      const prototype: unknown = Object.getPrototypeOf(view);
      if (
        typeof prototype === "object" &&
        prototype !== null &&
        !this.patchedPrototypes.has(prototype)
      ) {
        this.patchPrototype(prototype);
        patched = true;
      }
      if (!this.patchedViews.has(view)) {
        this.attachInputListener(view);
        this.patchedViews.add(view);
        patched = true;
      }
    }
    return patched;
  }

  private shouldHandleQuery(query: string): boolean {
    return this.getSettings().globalSearch && isChoseongSearchQuery(query);
  }

  private patchPrototype(prototype: object): void {
    this.uninstallers.push(
      around(
        prototype as SearchViewPrototypeLike,
        createStartSearchFactories({
          shouldHandle: (view) =>
            this.shouldHandleQuery(view.searchComponent?.getValue?.() ?? ""),
          run: (view) => this.runSearch(view),
        }),
      ),
    );
    this.patchedPrototypes.add(prototype);
  }

  private attachInputListener(view: SearchView): void {
    const container = view.containerEl;
    if (!container || typeof container.addEventListener !== "function") {
      return;
    }
    const handler = (event: Event): void => {
      const input = view.searchComponent?.inputEl;
      if (!input || event.target !== input) {
        return;
      }
      if (!this.shouldHandleQuery(input.value)) {
        return;
      }
      event.stopPropagation();
      try {
        this.runSearch(view);
      } catch (error) {
        console.error("Choseong Search: search view matching failed", error);
      }
    };
    container.addEventListener("input", handler, true);
    this.uninstallers.push(() =>
      container.removeEventListener("input", handler, true),
    );
  }

  private runSearch(view: SearchView): void {
    const query = view.searchComponent?.getValue?.() ?? "";
    const metadata = this.app.metadataCache as unknown as {
      isUserIgnored?: (path: string) => boolean;
    };
    const doc = typeof activeDocument === "undefined" ? null : activeDocument;
    const language =
      doc?.documentElement.lang ||
      (typeof navigator === "undefined" ? "" : navigator.language) ||
      "";
    runChoseongGlobalSearch(
      view,
      query,
      this.app.vault.getFiles(),
      (path) => metadata.isUserIgnored?.(path) ?? false,
      language,
    );
  }
}

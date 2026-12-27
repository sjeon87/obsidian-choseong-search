import { around } from "monkey-around";
import { App, Modal, parseFrontMatterAliases, TFile } from "obsidian";
import { hasJamo } from "./hangul.ts";
import {
  buildChoseongSuggestions,
  type FileSuggestOptions,
  type QuickSwitcherFileLike,
} from "./quick-switcher-results.ts";
import type { ChoseongSearchSettings } from "./settings.ts";

interface FileSuggestModalLike extends FileSuggestOptions {
  getSuggestions: (query: string) => unknown;
  allowCreateNewFile?: boolean;
}

interface ModalPrototypeLike {
  open: () => void;
}

interface SuggestionPrototypeLike {
  getSuggestions: (query: string) => unknown;
}

interface SwitcherPluginInstance {
  QuickSwitcherModal?: unknown;
}

type SuggestionOriginal = (
  modal: FileSuggestModalLike,
  query: string,
) => unknown;

interface SuggestionHandler {
  shouldHandle(query: unknown): boolean;
  build(modal: FileSuggestModalLike, query: string): unknown;
}

function wrapGetSuggestions(
  handler: SuggestionHandler,
  original: SuggestionOriginal,
): (this: FileSuggestModalLike, query: string) => unknown {
  return function (this: FileSuggestModalLike, query: string): unknown {
    if (!handler.shouldHandle(query)) {
      return original(this, query);
    }
    try {
      return handler.build(this, query);
    } catch (error) {
      console.error("Choseong Search: quick switcher matching failed", error);
      return original(this, query);
    }
  };
}

function createSuggestionFactories(handler: SuggestionHandler): {
  getSuggestions: (
    next: SuggestionPrototypeLike["getSuggestions"],
  ) => (this: FileSuggestModalLike, query: string) => unknown;
} {
  return {
    getSuggestions(next) {
      return wrapGetSuggestions(handler, (modal, query) =>
        next.call(modal, query),
      );
    },
  };
}

function createModalOpenFactories(hooks: {
  onOpen(modal: unknown): void;
}): { open: (next: ModalPrototypeLike["open"]) => (this: Modal) => void } {
  return {
    open(next) {
      return function (this: Modal): void {
        hooks.onOpen(this);
        next.call(this);
      };
    },
  };
}

function isFileSuggestModal(value: unknown): value is FileSuggestModalLike {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<FileSuggestModalLike>;
  return (
    typeof candidate.getSuggestions === "function" &&
    typeof candidate.shouldShowMarkdown === "boolean" &&
    typeof candidate.allowCreateNewFile === "boolean"
  );
}

/**
 * Adds choseong (Korean initial consonant) matching to Obsidian's Quick
 * Switcher. The switcher modal is an internal class, so it is reached through
 * the switcher plugin instance when available and otherwise patched on open
 * through the public Modal prototype.
 */
export class QuickSwitcherPatcher {
  private readonly uninstallers: Array<() => void> = [];
  private readonly instanceRestores: Array<() => void> = [];
  private readonly patchedPrototypes = new WeakSet<object>();
  private readonly patchedInstances = new WeakSet<object>();

  constructor(
    private readonly app: App,
    private readonly getSettings: () => ChoseongSearchSettings,
  ) {}

  install(): void {
    this.patchSwitcherClass();
    this.uninstallers.push(
      around(
        Modal.prototype as ModalPrototypeLike,
        createModalOpenFactories({
          onOpen: (modal) => this.patchInstanceIfNeeded(modal),
        }),
      ),
    );
  }

  uninstall(): void {
    while (this.uninstallers.length > 0) {
      this.uninstallers.pop()?.();
    }
    while (this.instanceRestores.length > 0) {
      this.instanceRestores.pop()?.();
    }
  }

  private patchSwitcherClass(): void {
    const modalClass = this.switcherInstance()?.QuickSwitcherModal;
    if (typeof modalClass !== "function") {
      return;
    }
    const prototype: unknown = (modalClass as { prototype?: unknown }).prototype;
    if (typeof prototype !== "object" || prototype === null) {
      return;
    }
    this.patchPrototype(prototype);
  }

  private switcherInstance(): SwitcherPluginInstance | null {
    const internalPlugins = this.app as unknown as {
      internalPlugins?: {
        plugins?: Record<
          string,
          { instance?: SwitcherPluginInstance } | undefined
        >;
      };
    };
    return internalPlugins.internalPlugins?.plugins?.switcher?.instance ?? null;
  }

  private patchPrototype(prototype: object): void {
    if (this.patchedPrototypes.has(prototype)) {
      return;
    }
    this.uninstallers.push(
      around(
        prototype as SuggestionPrototypeLike,
        createSuggestionFactories(this.createHandler()),
      ),
    );
    this.patchedPrototypes.add(prototype);
  }

  private patchInstanceIfNeeded(modal: unknown): void {
    if (!isFileSuggestModal(modal) || this.patchedInstances.has(modal)) {
      return;
    }
    if (this.hasPatchedPrototype(modal)) {
      return;
    }

    const original = modal.getSuggestions;
    const hadOwnProperty = Object.prototype.hasOwnProperty.call(
      modal,
      "getSuggestions",
    );
    const wrapper = wrapGetSuggestions(
      this.createHandler(),
      (target, query) => original.call(target, query),
    );

    modal.getSuggestions = wrapper;
    this.patchedInstances.add(modal);
    this.instanceRestores.push(() => {
      if (modal.getSuggestions !== wrapper) {
        return;
      }
      if (hadOwnProperty) {
        modal.getSuggestions = original;
      } else {
        delete (modal as { getSuggestions?: unknown }).getSuggestions;
      }
    });
  }

  private hasPatchedPrototype(value: object): boolean {
    let prototype: unknown = Object.getPrototypeOf(value);
    while (typeof prototype === "object" && prototype !== null) {
      if (this.patchedPrototypes.has(prototype)) {
        return true;
      }
      prototype = Object.getPrototypeOf(prototype);
    }
    return false;
  }

  private createHandler(): SuggestionHandler {
    return {
      shouldHandle: (query) =>
        this.getSettings().quickSwitcher &&
        typeof query === "string" &&
        hasJamo(query),
      build: (modal, query) => this.buildSuggestions(modal, query),
    };
  }

  private buildSuggestions(modal: FileSuggestModalLike, query: string) {
    const metadata = this.app.metadataCache as unknown as {
      isUserIgnored?: (path: string) => boolean;
    };
    const registry = this.attachmentRegistry(modal);

    return buildChoseongSuggestions(query, this.app.vault.getFiles(), {
      options: modal,
      aliasesOf: (file) => this.aliasesOf(file),
      isIgnored: (path) => metadata.isUserIgnored?.(path) ?? false,
      isAttachmentShown: (extension) =>
        registry?.isExtensionRegistered?.(extension) ?? false,
      matchAliases: this.getSettings().matchAliases,
    });
  }

  private aliasesOf(file: QuickSwitcherFileLike): string[] {
    if (!(file instanceof TFile)) {
      return [];
    }
    const cache = this.app.metadataCache.getFileCache(file);
    const frontmatter = cache?.frontmatter;
    if (!frontmatter) {
      return [];
    }
    return parseFrontMatterAliases(frontmatter) ?? [];
  }

  private attachmentRegistry(
    modal: FileSuggestModalLike,
  ): { isExtensionRegistered?: (extension: string) => boolean } | null {
    const app = this.app as unknown as {
      viewRegistry?: { isExtensionRegistered?: (extension: string) => boolean };
      embedRegistry?: {
        isExtensionRegistered?: (extension: string) => boolean;
      };
    };
    return modal.context === "view"
      ? (app.viewRegistry ?? null)
      : (app.embedRegistry ?? null);
  }
}

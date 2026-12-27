export interface ChoseongSearchSettings {
  /** Answer queries that contain Hangul jamo in the Quick Switcher. */
  quickSwitcher: boolean;
  /** Answer queries that contain Hangul jamo in the Search view. */
  globalSearch: boolean;
  /** Also match note aliases in the Quick Switcher. */
  matchAliases: boolean;
}

export const DEFAULT_SETTINGS: ChoseongSearchSettings = {
  quickSwitcher: true,
  globalSearch: true,
  matchAliases: true,
};

export function sanitizeSettings(raw: unknown): ChoseongSearchSettings {
  const input =
    typeof raw === "object" && raw !== null
      ? (raw as Partial<Record<keyof ChoseongSearchSettings, unknown>>)
      : {};
  return {
    quickSwitcher:
      typeof input.quickSwitcher === "boolean"
        ? input.quickSwitcher
        : DEFAULT_SETTINGS.quickSwitcher,
    globalSearch:
      typeof input.globalSearch === "boolean"
        ? input.globalSearch
        : DEFAULT_SETTINGS.globalSearch,
    matchAliases:
      typeof input.matchAliases === "boolean"
        ? input.matchAliases
        : DEFAULT_SETTINGS.matchAliases,
  };
}

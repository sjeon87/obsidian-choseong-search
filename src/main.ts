import { Plugin } from "obsidian";
import { QuickSwitcherPatcher } from "./quick-switcher-patcher.ts";
import { SearchViewPatcher } from "./search-view-patcher.ts";
import {
  DEFAULT_SETTINGS,
  sanitizeSettings,
  type ChoseongSearchSettings,
} from "./settings.ts";
import { ChoseongSearchSettingTab } from "./settings-tab.ts";

export default class ChoseongSearchPlugin extends Plugin {
  settings: ChoseongSearchSettings = { ...DEFAULT_SETTINGS };
  private quickSwitcherPatcher: QuickSwitcherPatcher | null = null;
  private searchViewPatcher: SearchViewPatcher | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new ChoseongSearchSettingTab(this.app, this));

    this.quickSwitcherPatcher = new QuickSwitcherPatcher(
      this.app,
      () => this.settings,
    );
    this.quickSwitcherPatcher.install();

    this.searchViewPatcher = new SearchViewPatcher(
      this.app,
      () => this.settings,
    );
    this.searchViewPatcher.install();
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.searchViewPatcher?.patchExistingViews();
      }),
    );
    this.app.workspace.onLayoutReady(() => {
      this.searchViewPatcher?.patchExistingViews();
    });
  }

  onunload(): void {
    this.quickSwitcherPatcher?.uninstall();
    this.quickSwitcherPatcher = null;
    this.searchViewPatcher?.uninstall();
    this.searchViewPatcher = null;
  }

  async onExternalSettingsChange(): Promise<void> {
    await this.loadSettings();
  }

  async loadSettings(): Promise<void> {
    this.settings = sanitizeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  getSettingValue(key: string): unknown {
    if (Object.prototype.hasOwnProperty.call(this.settings, key)) {
      return this.settings[key as keyof ChoseongSearchSettings];
    }
    return undefined;
  }

  async updateSettingValue(key: string, value: unknown): Promise<void> {
    this.settings = sanitizeSettings({ ...this.settings, [key]: value });
    await this.saveSettings();
  }
}

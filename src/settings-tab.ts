import {
  App,
  PluginSettingTab,
  Setting,
  type SettingDefinitionItem,
} from "obsidian";
import type ChoseongSearchPlugin from "./main.ts";
import { DEFAULT_SETTINGS, type ChoseongSearchSettings } from "./settings.ts";

interface ToggleDefinition {
  key: keyof ChoseongSearchSettings;
  name: string;
  desc: string;
}

const TOGGLES: ToggleDefinition[] = [
  {
    key: "quickSwitcher",
    name: "Quick switcher",
    desc: "Match files by Korean initial consonants when the query contains jamo. For example, type ㅎㅇ to find 회의록.",
  },
  {
    key: "globalSearch",
    name: "Search",
    desc: "Match file names by Korean initial consonants in the search view. Queries that contain jamo match file names only.",
  },
  {
    key: "matchAliases",
    name: "Match aliases",
    desc: "Also match note aliases by initial consonants in the quick switcher.",
  },
];

export class ChoseongSearchSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: ChoseongSearchPlugin,
  ) {
    super(app, plugin);
  }

  getControlValue(key: string): unknown {
    return this.plugin.getSettingValue(key);
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    await this.plugin.updateSettingValue(key, value);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return TOGGLES.map((toggle) => ({
      name: toggle.name,
      desc: toggle.desc,
      control: {
        type: "toggle",
        key: toggle.key,
        defaultValue: DEFAULT_SETTINGS[toggle.key],
      },
    }));
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    for (const toggle of TOGGLES) {
      new Setting(containerEl)
        .setName(toggle.name)
        .setDesc(toggle.desc)
        .addToggle((control) =>
          control
            .setValue(this.plugin.settings[toggle.key])
            .onChange(async (value) => {
              await this.plugin.updateSettingValue(toggle.key, value);
            }),
        );
    }
  }
}

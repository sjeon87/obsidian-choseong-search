# Choseong Search

**English** | [한국어](README.ko.md)

<a href="https://www.buymeacoffee.com/lungo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="41" width="174"></a>

Find notes in the **Quick Switcher** and **Search** by Korean initial consonants (choseong). Type `ㅇㅅㄷㅇ` to find **옵시디언**, or `ㅎㅇ` to find **회의록**. Works on both desktop and mobile (macOS, Windows, Linux, iOS, and Android).

Obsidian's built-in matching compares the characters you type with the characters in a note's name. Korean initial consonants are not the same characters as the syllables they stand for, so a query like `ㅇㅅㄷㅇ` finds nothing. **Choseong Search** adds choseong-aware matching to both search surfaces while leaving every other query to Obsidian.

👉 **[Install from Obsidian Community Plugins](https://community.obsidian.md/plugins/choseong-search)**

## Features

- **Quick Switcher choseong search**: Type initial consonants to match file names, paths, and note aliases. Matched syllables are highlighted in the suggestion list.
  - Respects the Quick Switcher's own filters: existing files only, attachments, images, all file types, and aliases.
  - Ignored files are downranked rather than hidden, just like the native switcher.
- **Search view choseong search**: Type initial consonants in the Search panel to list notes by file name. Results render in the native result list, so sorting, collapsing, and click-to-open behave exactly like normal search results.
- **Mixed and decomposed queries**:
  - Syllables and initial consonants can be combined: `회ㅇ` finds **회의록**.
  - Multiple words work in order: `회의 ㅇㄱ` finds **회의 안건**.
  - Fully decomposed jamo typing works too: `ㅇㅗㅂㅅㅣ` finds **옵시**.
- **Unicode-safe**: Handles both NFC and NFD file names (macOS stores Korean file names decomposed), with highlights landing on the correct characters.
- **Settings**: Toggle choseong matching separately for the Quick Switcher and the Search view, and turn alias matching on or off.
- **Desktop & mobile compatible**: Uses only Obsidian APIs with zero Node.js or Electron dependencies.

## How matching works

| Query | Finds |
|---|---|
| `ㅇㅅㄷㅇ` | 옵시디언, 옵시디언 볼트 |
| `ㅎㅇ` | 회의록, 회의 자료 |
| `회ㅇ` | 회의록 |
| `회의 ㅇㄱ` | 회의 안건 |
| `ㅇㅗㅂㅅㅣ` | 옵시디어… |

- A query that contains jamo (initial consonants, vowels, or decomposed jamo) is answered by Choseong Search. Queries without jamo are passed straight to Obsidian, so normal search is unchanged.
- A token made only of initial consonants matches a **consecutive run of syllable initials** (the classic Korean choseong search). Spaces, punctuation, and Latin text between syllables do not break the run.
- A syllable matches only the same syllable, and a batchim (final consonant) is not treated as an initial consonant: `ㅅ` does not match **앗**.
- Latin text matches case-insensitively.

## Settings

**Settings → Choseong Search**

- **Quick switcher**: Match files by Korean initial consonants in the Quick Switcher.
- **Search**: Match file names by Korean initial consonants in the Search view.
- **Match aliases**: Also match note aliases by initial consonants in the Quick Switcher.

## Limitations

- In the Search view, choseong queries match **file names only**, not file contents.
- Queries that use Obsidian search syntax (`file:`, `path:`, quotes, regular expressions, `-` negation) are passed to Obsidian's own parser unchanged.
- In the Quick Switcher, choseong matching covers files and aliases; unresolved links and bookmarks are left to Obsidian's native matcher.
- Choseong Search hooks into Obsidian's internal Quick Switcher modal and Search view. It was verified on Obsidian 1.16.2. If a future Obsidian version changes those internals, matching falls back to Obsidian's native behavior without breaking the app.

## Privacy & disclosures

- **100% local**: This plugin makes no network requests, requires no external account or payment, contains no ads, accesses no files outside the vault, and collects no telemetry.

## Installation

### From Obsidian Community Plugins (Recommended)

1. Open **Settings → Community plugins** in Obsidian and click **Browse**.
2. Search for **Choseong Search** (or open [the plugin directory page](https://community.obsidian.md/plugins/choseong-search)).
3. Click **Install**, then **Enable**.

### Via BRAT

1. Install and enable the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin in Obsidian.
2. Open BRAT settings → **Add Beta plugin**.
3. Enter `sjeon87/obsidian-choseong-search` and click **Add Plugin**.
4. Enable **Choseong Search** in **Settings → Community plugins**.

### Manual installation

1. Download `main.js` and `manifest.json` from the latest GitHub Release.
2. Copy both files into `<YOUR_VAULT>/.obsidian/plugins/choseong-search/`.
3. Reload Obsidian and enable **Choseong Search** in **Settings → Community plugins**.

## Development & build

```bash
npm install
npm run lint
npm run build
npm test
```

## Support

If this plugin is useful to you, you can buy me a coffee:

<a href="https://www.buymeacoffee.com/lungo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="41" width="174"></a>

## License

[MIT](LICENSE)

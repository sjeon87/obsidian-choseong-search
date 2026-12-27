import assert from "node:assert/strict";
import test from "node:test";
import {
  buildChoseongSuggestions,
  displayPath,
  type ChoseongSuggestion,
  type QuickSwitcherFileLike,
} from "../src/quick-switcher-results.ts";

function file(path: string): QuickSwitcherFileLike {
  const name = path.split("/").pop() ?? path;
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot + 1) : "";
  const basename = dot > 0 ? name.slice(0, dot) : name;
  return { path, name, basename, extension };
}

const FILES = [
  file("10-projects/회의록.md"),
  file("20-areas/한글 공부.md"),
  file("30-resources/옵시디언 팁.md"),
  file("attachments/그림.png"),
  file("attachments/회의자료.pdf"),
];

function pathsOf(suggestions: ChoseongSuggestion[]): string[] {
  return suggestions.map((suggestion) => suggestion.file.path);
}

test("displayPath strips only the markdown extension", () => {
  assert.equal(displayPath(file("a/b.md")), "a/b");
  assert.equal(displayPath(file("a/b.pdf")), "a/b.pdf");
  assert.equal(displayPath(file("a/b.md.md")), "a/b.md");
});

test("finds files by choseong and highlights the matched part of the path", () => {
  const suggestions = buildChoseongSuggestions("ㅇㅅㄷㅇ", FILES, {
    options: {},
  });
  assert.deepEqual(pathsOf(suggestions), ["30-resources/옵시디언 팁.md"]);
  const suggestion = suggestions[0];
  assert.equal(suggestion.type, "file");
  assert.deepEqual(suggestion.match.matches, [[13, 17]]);
});

test("matches every file whose name initials match, including attachments", () => {
  const suggestions = buildChoseongSuggestions("ㅎㅇ", FILES, {
    options: {},
  });
  assert.deepEqual(
    pathsOf(suggestions).sort(),
    ["10-projects/회의록.md", "attachments/회의자료.pdf"],
  );
});

test("respects the modal's image and attachment filters", () => {
  const images = buildChoseongSuggestions("ㄱㄹ", FILES, {
    options: { shouldShowImages: true },
  });
  assert.deepEqual(pathsOf(images), ["attachments/그림.png"]);

  const hiddenImages = buildChoseongSuggestions("ㄱㄹ", FILES, {
    options: { shouldShowImages: false },
  });
  assert.deepEqual(hiddenImages, []);

  const hiddenAttachments = buildChoseongSuggestions("ㅎㅇ", FILES, {
    options: { shouldShowNonImageAttachments: false },
  });
  assert.deepEqual(pathsOf(hiddenAttachments), ["10-projects/회의록.md"]);

  const registeredAttachments = buildChoseongSuggestions("ㅎㅇ", FILES, {
    options: { shouldShowNonImageAttachments: true },
    isAttachmentShown: (extension) => extension === "pdf",
  });
  assert.equal(registeredAttachments.length, 2);

  const unregistered = buildChoseongSuggestions("ㅎㅇ", FILES, {
    options: { shouldShowNonImageAttachments: true },
    isAttachmentShown: () => false,
  });
  assert.deepEqual(pathsOf(unregistered), ["10-projects/회의록.md"]);

  const allTypes = buildChoseongSuggestions("ㅎㅇ", FILES, {
    options: { shouldShowAllTypes: true, shouldShowNonImageAttachments: false },
  });
  assert.equal(allTypes.length, 2);
});

test("respects markdown and canvas toggles", () => {
  const files = [file("a/회의록.md"), file("b/회의 캔버스.canvas")];
  assert.equal(
    buildChoseongSuggestions("ㅎㅇ", files, { options: {} }).length,
    2,
  );
  assert.deepEqual(
    pathsOf(
      buildChoseongSuggestions("ㅎㅇ", files, {
        options: { shouldShowMarkdown: false },
      }),
    ),
    ["b/회의 캔버스.canvas"],
  );
  assert.deepEqual(
    pathsOf(
      buildChoseongSuggestions("ㅎㅇ", files, {
        options: { shouldShowCanvas: false },
      }),
    ),
    ["a/회의록.md"],
  );
});

test("matches aliases when enabled", () => {
  const aliases = new Map<string, string[]>([
    ["30-resources/옵시디언 팁.md", ["위키"]],
  ]);
  const deps = {
    options: {},
    aliasesOf: (f: QuickSwitcherFileLike) => aliases.get(f.path) ?? [],
  };

  const suggestions = buildChoseongSuggestions("ㅇㅋ", FILES, deps);
  assert.equal(suggestions.length, 1);
  const [aliasSuggestion] = suggestions;
  assert.equal(aliasSuggestion.type, "alias");
  assert.equal(
    aliasSuggestion.type === "alias" ? aliasSuggestion.alias : "",
    "위키",
  );
  assert.equal(aliasSuggestion.file.path, "30-resources/옵시디언 팁.md");
  assert.deepEqual(aliasSuggestion.match.matches, [[0, 2]]);

  assert.deepEqual(
    buildChoseongSuggestions("ㅇㅋ", FILES, { ...deps, matchAliases: false }),
    [],
  );
  assert.deepEqual(
    buildChoseongSuggestions("ㅇㅋ", FILES, {
      ...deps,
      options: { shouldShowAlias: false },
    }),
    [],
  );
});

test("downranks ignored files instead of hiding them", () => {
  const files = [file("a/회의록.md"), file("b/회의 기록.md")];
  const suggestions = buildChoseongSuggestions("ㅎㅇ", files, {
    options: {},
    isIgnored: (path) => path === "a/회의록.md",
  });
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].file.path, "b/회의 기록.md");
  assert.equal(suggestions[1].file.path, "a/회의록.md");
  assert.equal(suggestions[1].downranked, true);
  assert.equal(suggestions[0].downranked, undefined);
});

test("ranks earlier, word-start matches higher", () => {
  const files = [file("가나/한글.md"), file("한글.md")];
  const suggestions = buildChoseongSuggestions("ㅎㄱ", files, { options: {} });
  assert.deepEqual(pathsOf(suggestions), ["한글.md", "가나/한글.md"]);
});

test("returns nothing without jamo so the native switcher can answer", () => {
  assert.deepEqual(buildChoseongSuggestions("한글", FILES, { options: {} }), []);
  assert.deepEqual(buildChoseongSuggestions("", FILES, { options: {} }), []);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGlobalSearchMatches,
  formatResultCount,
  runChoseongGlobalSearch,
  searchTargetOf,
  type SearchFileLike,
  type SearchViewLike,
} from "../src/search-view-runner.ts";

function file(path: string): SearchFileLike {
  const name = path.split("/").pop() ?? path;
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot + 1) : "";
  const basename = dot > 0 ? name.slice(0, dot) : name;
  return { path, name, basename, extension };
}

const FILES = [
  file("00-capture/옵시디언 팁.md"),
  file("00-capture/회의록.md"),
  file("attachments/회의자료.pdf"),
];

test("searchTargetOf uses the basename for notes and the name otherwise", () => {
  assert.equal(searchTargetOf(file("a/회의록.md")), "회의록");
  assert.equal(searchTargetOf(file("a/회의자료.pdf")), "회의자료.pdf");
});

test("matches note titles by choseong and reports basename ranges", () => {
  const results = buildGlobalSearchMatches("ㅇㅅㄷㅇ", FILES);
  assert.deepEqual(
    results.map((result) => result.file.path),
    ["00-capture/옵시디언 팁.md"],
  );
  assert.deepEqual(results[0].matches, [[0, 4]]);
});

test("matches attachments by their full file name", () => {
  const results = buildGlobalSearchMatches("ㅎㅇ", FILES);
  assert.deepEqual(
    results.map((result) => result.file.path),
    ["00-capture/회의록.md", "attachments/회의자료.pdf"],
  );
  const pdf = results.find((result) => result.file.extension === "pdf");
  assert.ok(pdf);
  assert.deepEqual(pdf.matches, [[0, 2]]);
});

test("skips ignored files and non-choseong queries", () => {
  assert.deepEqual(
    buildGlobalSearchMatches("ㅇㅅㄷㅇ", FILES, (path) =>
      path.includes("옵시디언"),
    ),
    [],
  );
  assert.deepEqual(buildGlobalSearchMatches("회의", FILES), []);
  assert.deepEqual(buildGlobalSearchMatches("file:ㅇㅅㄷㅇ", FILES), []);
});

test("formats result counts in English and Korean", () => {
  assert.equal(formatResultCount(1, "en"), "1 result");
  assert.equal(formatResultCount(2, "en-US"), "2 results");
  assert.equal(formatResultCount(0, ""), "0 results");
  assert.equal(formatResultCount(3, "ko"), "3개 결과");
  assert.equal(formatResultCount(3, "ko-KR"), "3개 결과");
});

interface FakeView {
  view: SearchViewLike;
  calls: unknown[];
  added: Array<{
    file: SearchFileLike;
    match: { filename: Array<[number, number]> };
    content: string;
  }>;
}

function makeFakeView(): FakeView {
  const calls: unknown[] = [];
  const added: FakeView["added"] = [];
  const view: SearchViewLike = {
    app: {
      workspace: {
        requestSaveLayout: () => calls.push("saveLayout"),
      },
    },
    dom: {
      emptyResults: () => calls.push("emptyResults"),
      stopLoader: () => calls.push("stopLoader"),
      setFocusedItem: (item) => calls.push(["focus", item]),
      addResult: (f, match, content) => {
        added.push({ file: f, match, content });
        return {
          renderContentMatches: () => calls.push(["render", f.path]),
        };
      },
    },
    searchInfoEl: {
      empty: () => calls.push("infoEmpty"),
      createDiv: (options) => calls.push(["info", options.text]),
    },
    infoEl: { show: () => calls.push("infoShow") },
    resultCountEl: { setText: (text) => calls.push(["count", text]) },
    searchQuery: "stale",
    stopSearch: () => calls.push("stopSearch"),
    requestSaveSearch: () => calls.push("saveSearch"),
  };
  return { view, calls, added };
}

function hasCall(calls: unknown[], expected: unknown): boolean {
  const serialized = JSON.stringify(expected);
  return calls.some((call) => JSON.stringify(call) === serialized);
}

test("runChoseongGlobalSearch renders filename matches into the native dom", () => {
  const { view, calls, added } = makeFakeView();
  const count = runChoseongGlobalSearch(view, "ㅎㅇ", FILES, undefined, "en");

  assert.equal(count, 2);
  assert.equal(added.length, 2);
  assert.deepEqual(
    added.map((entry) => entry.file.path),
    ["00-capture/회의록.md", "attachments/회의자료.pdf"],
  );
  assert.deepEqual(added[0].match, { filename: [[0, 2]] });
  assert.equal(added[0].content, "");
  assert.equal(view.searchQuery, null);

  assert.ok(calls.includes("stopSearch"));
  assert.ok(calls.includes("emptyResults"));
  assert.ok(calls.includes("stopLoader"));
  assert.ok(calls.includes("infoShow"));
  assert.ok(calls.includes("saveLayout"));
  assert.ok(calls.includes("saveSearch"));
  assert.ok(hasCall(calls, ["focus", null]));
  assert.ok(hasCall(calls, ["count", "2 results"]));
  assert.ok(hasCall(calls, ["render", "00-capture/회의록.md"]));
  assert.ok(hasCall(calls, ["render", "attachments/회의자료.pdf"]));
});

test("runChoseongGlobalSearch reports zero results without throwing", () => {
  const { view, calls, added } = makeFakeView();
  const count = runChoseongGlobalSearch(view, "ㅉㅉㅉ", FILES, undefined, "ko");
  assert.equal(count, 0);
  assert.equal(added.length, 0);
  assert.ok(hasCall(calls, ["count", "0개 결과"]));
});

test("runChoseongGlobalSearch tolerates a view without a dom", () => {
  const view: SearchViewLike = { stopSearch: () => undefined };
  assert.equal(runChoseongGlobalSearch(view, "ㅎㅇ", FILES), 0);
});

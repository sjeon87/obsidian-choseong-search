import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../src/settings.ts";

test("sanitizeSettings falls back to defaults", () => {
  assert.deepEqual(sanitizeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(sanitizeSettings(undefined), DEFAULT_SETTINGS);
  assert.deepEqual(sanitizeSettings("nope"), DEFAULT_SETTINGS);
  assert.deepEqual(sanitizeSettings({ quickSwitcher: "no" }), DEFAULT_SETTINGS);
});

test("sanitizeSettings keeps valid booleans and drops unknown keys", () => {
  assert.deepEqual(
    sanitizeSettings({ quickSwitcher: false, globalSearch: false }),
    { quickSwitcher: false, globalSearch: false, matchAliases: true },
  );
  assert.deepEqual(
    sanitizeSettings({ matchAliases: false, extra: true }),
    { quickSwitcher: true, globalSearch: true, matchAliases: false },
  );
});

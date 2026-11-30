import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("map HTML has balanced script elements and loads the auth entry module", () => {
  const tags = [...html.matchAll(/<script\\b[^>]*>|<\\/script>/gi)].map(match => match[0]);
  let depth = 0;
  for (const tag of tags) {
    if (/^<\\/script/i.test(tag)) depth--;
    else depth++;
    assert.ok(depth >= 0, "script closing tag must have a matching opening tag");
  }
  assert.equal(depth, 0, "all script elements must be closed");
  assert.equal(tags.filter(tag => /type="module"\\s+src="auth-entry\\.js"/i.test(tag)).length, 1);
});

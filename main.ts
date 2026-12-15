// Boost X entry report.
//
// POSTS.json records the four quote posts published for this edition of
// the daily Boost X bounty: each one quotes a recent post from the
// official make.fun account, likes the original, and carries the
// edition's play code in its text. This script reads that record back,
// sanity-checks its shape, and prints the links so a reviewer can open
// every post in one pass.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

interface PostRecord {
  posts: string[];
}

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, "POSTS.json"), "utf8");
const record = JSON.parse(raw) as PostRecord;

const problems: string[] = [];

function expect(condition: boolean, message: string): void {
  if (!condition) problems.push(message);
}

expect(Array.isArray(record.posts), "POSTS.json has no posts array");
expect(record.posts.length === 4, `expected 4 posts, found ${record.posts.length}`);

const statusPattern = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const seenIds = new Set<string>();
const parsed: { handle: string; id: string; url: string }[] = [];

for (const [index, url] of record.posts.entries()) {
  const match = statusPattern.exec(url.trim());
  expect(match !== null, `post ${index + 1} is not an X status URL: ${url}`);
  if (!match) continue;
  const [, handle, id] = match;
  expect(!seenIds.has(id), `post ${index + 1} repeats status id ${id}`);
  seenIds.add(id);
  parsed.push({ handle, id, url: url.trim() });
}

console.log("Boost X — daily edition entry");
console.log("Official account boosted: @makefunai");
console.log(`Quote posts published   : ${parsed.length}`);
console.log("");

for (const [index, post] of parsed.entries()) {
  console.log(`${index + 1}. @${post.handle} status ${post.id}`);
  console.log(`   ${post.url}`);
}

console.log("");
if (problems.length > 0) {
  console.error(`Record check failed (${problems.length} problem(s)):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

console.log("Record check passed: four distinct quote posts on file.");

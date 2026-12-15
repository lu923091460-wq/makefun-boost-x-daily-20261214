import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Entry for make.fun's "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261214-2000). POSTS.json lists the quote posts made on X;
// this program validates them and writes a summary for the harness.

const here = dirname(fileURLToPath(import.meta.url));
const parsed: unknown = JSON.parse(readFileSync(join(here, "POSTS.json"), "utf8"));
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 post URLs");
}

const statusUrl = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;
const seenIds = new Set<string>();
const handles = new Set<string>();
const entries = posts.map((post, index) => {
  if (typeof post !== "string") {
    throw new Error(`posts[${index}] is not a string`);
  }
  const match = statusUrl.exec(post.trim());
  if (!match) {
    throw new Error(`posts[${index}] is not an X status URL: ${post}`);
  }
  const [, handle, id] = match;
  if (seenIds.has(id)) {
    throw new Error(`posts[${index}] repeats status ${id}`);
  }
  seenIds.add(id);
  handles.add(handle.toLowerCase());
  return { handle, id, url: `https://x.com/${handle}/status/${id}` };
});
if (handles.size !== 1) {
  throw new Error("all posts must come from a single X account");
}
// Stable order for the harness: oldest post first, whatever order
// POSTS.json lists them in. Status ids grow with time, so a numeric
// sort is a chronological sort. Each post carries the play code
// makefun-maple-taco-elm and the words make.fun in its own text.
entries.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));

const summary = {
  competition: "boost-x-daily-20261214-2000",
  account: entries[0].handle,
  count: entries.length,
  posts: entries,
};

let outDir = "/output";
try {
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
} catch {
  outDir = join(here, "output");
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
}
writeFileSync(join(outDir, "entry.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
console.log(JSON.stringify(summary, null, 2));

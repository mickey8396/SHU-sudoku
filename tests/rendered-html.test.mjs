import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("static export contains the SITE 81 product shell", async () => {
  const html = await readFile(new URL("out/index.html", root), "utf8");
  assert.match(html, /<html[^>]*lang="zh-Hant"/i);
  assert.match(html, /<title>SITE 81｜81 格，不接受差不多<\/title>/i);
  assert.match(
    html,
    /rel="manifest"[^>]*href="\/manifest\.webmanifest"/i,
  );
  assert.match(html, /SITE 81/);
  assert.match(html, /site81-icon-180\.png/);
  assert.match(html, /site81-icon-192\.png/);
  assert.match(html, /81 格，不接受差不多/);
  assert.match(html, /每日挑戰/);
  assert.match(html, /自由遊玩/);
  assert.match(html, /Designer for Designer/i);
  assert.doesNotMatch(
    html,
    /codex-preview|react-loading-skeleton|Starter Project/i,
  );
});

test("keeps local-first, offline, and daily challenge decisions explicit", async () => {
  const [layout, manifestSource, page, principles, packageJson, worker] =
    await Promise.all([
      readFile(new URL("app/layout.tsx", root), "utf8"),
      readFile(new URL("app/manifest.ts", root), "utf8"),
      readFile(new URL("app/page.tsx", root), "utf8"),
      readFile(new URL("PROJECT_PRINCIPLES.md", root), "utf8"),
      readFile(new URL("package.json", root), "utf8"),
      readFile(new URL("public/sw.js", root), "utf8"),
    ]);

  assert.match(layout, /applicationName:\s*"SITE 81"/);
  assert.match(manifestSource, /name:\s*"SITE 81 數獨"/);
  assert.match(manifestSource, /short_name:\s*"SITE 81"/);
  assert.match(page, /site81-daily-v1/);
  assert.match(page, /過去日期也可以補玩/);
  assert.match(page, /沒有網路也能繼續玩/);
  assert.match(page, /只保存在這台手機/);
  assert.match(page, /LIGHT_PALETTES/);
  assert.match(page, /DARK_PALETTES/);
  assert.match(principles, /唯一解/);
  assert.match(principles, /手機優先/);
  assert.match(packageJson, /"name": "site81-sudoku"/);
  assert.match(worker, /site81-shell-v2/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("app/_sites-preview", root)));
});

test("exports an installable SITE 81 Web App manifest", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("out/manifest.webmanifest", root), "utf8"),
  );

  assert.equal(manifest.name, "SITE 81 數獨");
  assert.equal(manifest.short_name, "SITE 81");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "portrait");
  assert.deepEqual(
    manifest.icons.map((icon) => [icon.src, icon.sizes, icon.type]),
    [
      ["/icons/site81/site81-icon-192.png", "192x192", "image/png"],
      ["/icons/site81/site81-icon-512.png", "512x512", "image/png"],
    ],
  );
  await access(new URL("out/icons/site81/site81-icon-180.png", root));
  await access(new URL("out/icons/site81/site81-icon-192.png", root));
  await access(new URL("out/icons/site81/site81-icon-512.png", root));
  await access(new URL("out/sw.js", root));
});

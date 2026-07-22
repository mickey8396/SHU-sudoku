import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("static export contains the finished Sudoku product shell", async () => {
  const html = await readFile(new URL("out/index.html", root), "utf8");
  assert.match(html, /<html[^>]*lang="zh-Hant"/i);
  assert.match(html, /<title>序日｜安靜地玩一題數獨<\/title>/i);
  assert.match(html, /rel="manifest"[^>]*href="\/manifest\.webmanifest"/i);
  assert.match(html, /stage-01-morning-mist-192\.webp/i);
  assert.match(html, /序日/);
  assert.match(html, /先選一段旅程/);
  assert.match(html, /選擇關卡/);
  assert.match(html, /晨霧/);
  assert.match(html, /月序/);
  assert.match(html, /已完成關卡可重複挑戰/);
  assert.match(html, /1,000/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Starter Project/i);
});

test("keeps product metadata, principles, and starter cleanup in place", async () => {
  const [layout, manifestSource, page, principles, packageJson] = await Promise.all([
    readFile(new URL("app/layout.tsx", root), "utf8"),
    readFile(new URL("app/manifest.ts", root), "utf8"),
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("PROJECT_PRINCIPLES.md", root), "utf8"),
    readFile(new URL("package.json", root), "utf8"),
  ]);

  assert.match(layout, /locale:\s*"zh_TW"/);
  assert.match(layout, /applicationName:\s*"序日"/);
  assert.match(layout, /stage-01-morning-mist-192\.webp/);
  assert.match(manifestSource, /name:\s*"序日"/);
  assert.match(manifestSource, /short_name:\s*"序日"/);
  assert.match(page, /準備換裝置/);
  assert.match(page, /必須先加入帳號登入與後端資料庫同步/);
  assert.match(page, /可再挑戰/);
  assert.match(page, /再挑戰本章/);
  assert.match(page, /不會沿用剛完成的盤面/);
  assert.match(principles, /唯一解/);
  assert.match(principles, /手機優先/);
  assert.match(packageJson, /"name": "xuri-sudoku"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("app\/_sites-preview", root)));
});

test("exports the installable 序日 Web App manifest and selected icon", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("out/manifest.webmanifest", root), "utf8"),
  );

  assert.equal(manifest.name, "序日");
  assert.equal(manifest.short_name, "序日");
  assert.equal(manifest.display, "standalone");
  assert.equal(
    manifest.icons[0].src,
    "/icons/stages/stage-01-morning-mist-192.webp",
  );
  assert.equal(manifest.icons[0].sizes, "192x192");
  await access(new URL("out/icons/stages/stage-01-morning-mist-192.webp", root));
});

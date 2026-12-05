import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const project = fileURLToPath(new URL("../../", import.meta.url));
const assets = new URL("./.assets/", import.meta.url);
await mkdir(assets, { recursive: true });
const cssSource = new URL("../../src/app/globals.css", import.meta.url);
const css = await postcss([tailwind({ base: project, optimize: true })]).process(
  await readFile(cssSource, "utf8"), { from: fileURLToPath(cssSource) },
);
await Promise.all([
  build({
    absWorkingDir: project,
    entryPoints: ["cloudflare/prize-collab/client.tsx"],
    outfile: fileURLToPath(new URL("app.js", assets)),
    bundle: true,
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  }),
  writeFile(new URL("app.css", assets), css.css),
  writeFile(new URL("index.html", assets), `<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>경품 설정가 협업 · 도파냥</title>
<link rel="stylesheet" href="/app.css"><script defer src="/app.js"></script></head>
<body><div id="app"></div><noscript>페이지를 사용하려면 JavaScript를 켜 주세요.</noscript></body>
</html>`),
]);

import { chromium } from "playwright";
import fs from "node:fs";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/googletagmanager|_vercel|fonts.googleapis/, (r) => r.abort());
await ctx.route(/cdn\.jsdelivr\.net\/npm\/tesseract\.js@[^/]+\/dist\/worker\.min\.js/, (r) => r.fulfill({ contentType: "application/javascript", body: fs.readFileSync("node_modules/tesseract.js/dist/worker.min.js") }));
await ctx.route(/cdn\.jsdelivr\.net\/npm\/tesseract\.js-core@[^/]+\/(.*)$/, (r) => { const f = r.request().url().split("?")[0].split("/").pop(); console.log("core:", f); r.fulfill({ contentType: f.endsWith(".wasm") ? "application/wasm" : "application/javascript", body: fs.readFileSync("node_modules/tesseract.js-core/" + f) }); });
await ctx.route(/traineddata/, (r) => r.fulfill({ contentType: "application/octet-stream", body: fs.readFileSync("/tmp/tess/tel.traineddata.gz") }));
const p = await ctx.newPage();
p.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 160)));
await p.goto("http://localhost:3007/lipimala", { waitUntil: "load" }); await p.waitForTimeout(1500);
await p.locator('input[type="file"]').setInputFiles("/tmp/te-sample.png");
await p.getByRole("button", { name: "అక్షరాలు తీయండి" }).click();
const seen = []; const t0 = Date.now();
for (let i = 0; i < 900; i++) {
  const t = await p.locator(".rb-vprog").textContent().catch(() => null);
  if (t) { const x = t.replace(/\s+/g, " "); if (seen.at(-1) !== x) seen.push(x); }
  if (await p.locator(".rb-ocr__text").count()) break;
  const err = await p.locator(".rb-ocr__msg.is-bad").textContent().catch(() => null);
  if (err) { console.log("ERR", err); break; }
  await p.waitForTimeout(200);
}
console.log(((Date.now()-t0)/1000).toFixed(1)+"s"); console.log(seen.filter((_, i) => i % Math.max(1, Math.ceil(seen.length / 8)) === 0).join("\n"));
console.log("TEXT:", JSON.stringify(await p.locator(".rb-ocr__text").inputValue().catch(() => "none")));
console.log("NOTE:", await p.locator(".rb-ocr__msg").first().textContent().catch(() => ""));
await p.locator(".rb-ocr__result").scrollIntoViewIfNeeded().catch(() => {});
await p.screenshot({ path: "/tmp/ocr-result.png" });
await b.close();

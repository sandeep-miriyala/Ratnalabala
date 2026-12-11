import { chromium } from "playwright";
const b = await chromium.launch();
for (const vp of [{ width: 1366, height: 800 }, { width: 390, height: 844 }]) {
  const p = await b.newPage({ viewport: vp });
  await p.route(/googletagmanager|_vercel|fonts.googleapis/, (r) => r.abort());
  await p.goto("http://localhost:3007/", { waitUntil: "load" }); await p.waitForTimeout(1200);
  if (vp.width < 800) { await p.getByRole("button", { name: /మెనూ|menu/i }).first().click().catch(e=>console.log("nomenu",e.message.slice(0,80))); await p.waitForTimeout(600); }
  const btn = p.locator(".rb-navc__btn, [aria-label*='రంగు']").first();
  console.log(vp.width, "btn", await btn.count(), await btn.getAttribute("aria-label").catch(()=>null));
  if (vp.width >= 800) { await btn.click(); await p.waitForTimeout(400); }
  await p.screenshot({ path: `/tmp/navc-${vp.width}.png` });
  const opt = p.getByRole("button", { name: /కుంకుమ/ }).first();
  console.log("opt visible", await opt.isVisible().catch(()=>false));
  if (await opt.isVisible().catch(()=>false)) { await opt.click(); await p.waitForTimeout(400);
    console.log("bg", await p.evaluate(() => getComputedStyle(document.querySelector(".rb-nav")).backgroundColor)); }
  await p.close();
}
await b.close();

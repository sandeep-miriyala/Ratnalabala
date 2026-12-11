import { test, expect } from "@playwright/test";

/* sitemap, robots, తెలుగు 404, ఖాతాలో ఆటల ప్రగతి */

test("sitemap.xml లో మాలలు, పుస్తకాలు, వ్యాసాలు", async ({ request }) => {
  const r = await request.get("/sitemap.xml");
  expect(r.ok()).toBeTruthy();
  const xml = await r.text();
  expect(xml).toContain("https://ratnalabala.vercel.app/aksharamala");
  expect(xml).toContain("/pustakamala?v=ai-yugamlo-bhashalu");
  expect(xml).toContain("/pustakamala?b=");
  expect(xml).not.toContain("/admin");
});

test("robots.txt: admin, నా పేజీ, API వద్దు; sitemap link", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toMatch(/Disallow: \/admin/);
  expect(txt).toMatch(/Disallow: \/naa-peji/);
  expect(txt).toMatch(/Disallow: \/api\//);
  expect(txt).toContain("Sitemap: https://ratnalabala.vercel.app/sitemap.xml");
});

test("తెలియని పేజీ → తెలుగు 404, ఉపయోగకరమైన links", async ({ page }) => {
  const res = await page.goto("/ee-peji-ledu");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "ఈ పేజీ లేదు" })).toBeVisible();
  await expect(page.locator(".rb-404__list a")).toHaveCount(6);
  await expect(page.locator(".rb-404__list").getByRole("link", { name: /పుస్తకమాల/ })).toHaveAttribute("href", "/pustakamala");
});

test("ప్రవేశించాక: ఖాతాలోని ఆటల నక్షత్రాలు పరికరంలోకి, మార్పులు ఖాతాకు", async ({ page, context, baseURL, request }) => {
  await context.addCookies([{ name: "rb_user", value: "emu", url: baseURL! }]);
  const before = (await (await request.get("http://127.0.0.1:4100/api/main?endpoint=emu_state")).json()).progressPosts as number;
  await page.goto("/aatalu");
  // emulator ఖాతాలో letters స్థాయి 1 = 3 నక్షత్రాలు → పరికరంలో
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("rb-kids-games-v1") || "{}")?.letters?.["1"] ?? 0))
    .toBe(3);
  const after = (await (await request.get("http://127.0.0.1:4100/api/main?endpoint=emu_state")).json()).progressPosts as number;
  expect(after).toBeGreaterThan(before);
});

test("ప్రవేశించకపోతే ఖాతాకు ఏమీ పంపము", async ({ page }) => {
  let posted = false;
  page.on("request", (r) => {
    if (r.url().includes("endpoint=user_progress")) posted = true;
  });
  await page.goto("/aatalu");
  await page.waitForTimeout(1500);
  expect(posted).toBe(false);
});

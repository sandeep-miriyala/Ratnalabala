// final22: మెనూ రంగు, ప్రపంచ పంచాంగం (ఫోన్ సమయం ప్రకారం ఊరు), లిపిమాల, PDF బటన్
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager|_vercel\/insights|fonts\.googleapis/, (r) => r.abort());
});

test("మెనూ రంగు మారుతుంది, reload తర్వాత కూడా ఉంటుంది", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/");
  const btn = page.locator(".rb-navc__btn:visible").first();
  await expect(async () => {
    await btn.click();
    await expect(btn).toHaveAttribute("aria-expanded", "true", { timeout: 1500 });
  }).toPass({ timeout: 15000 });
  await page.locator(".rb-navc__opt:visible", { hasText: "కుంకుమ" }).first().click();
  const bg = () => page.evaluate(() => getComputedStyle(document.querySelector(".rb-nav")!).backgroundColor);
  await expect.poll(bg).toBe("rgb(92, 26, 27)");
  await page.reload();
  await expect.poll(bg).toBe("rgb(92, 26, 27)");
});

test.describe("అమెరికా ఫోన్ సమయం", () => {
  test.use({ timezoneId: "America/Chicago" });
  test("పంచాంగం డాలస్ అనుకుంటుంది, హైదరాబాద్ కాదు", async ({ page }) => {
    await page.goto("/panchangam");
    await expect(page.getByText(/డాలస్ సూర్యోదయం/).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("status").filter({ hasText: "డాలస్ అనుకుని" })).toBeVisible();
  });
});

test.describe("భారత్ ఫోన్ సమయం", () => {
  test.use({ timezoneId: "Asia/Kolkata" });
  test("పంచాంగం హైదరాబాద్", async ({ page }) => {
    await page.goto("/panchangam");
    await expect(page.getByText(/హైదరాబాద్ సూర్యోదయం/).first()).toBeVisible({ timeout: 15000 });
  });
});

test("లిపిమాల: రెండు ట్యాబ్‌లు, బటన్ కనిపిస్తుంది", async ({ page }) => {
  await page.goto("/lipimala");
  await expect(page.getByRole("tab").first()).toBeVisible();
  await expect(page.locator('input[type="file"]').first()).toBeAttached();
});

test("PDF ఎంచుకునే బటన్ అక్షరాలు కనిపిస్తాయి", async ({ page }) => {
  await page.goto("/prashnottari");
  const b = page.locator(".rb-pdfqa__pick").first();
  await expect(b).toBeVisible();
  const [fg, bg] = await b.evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.color, s.backgroundColor];
  });
  expect(fg).not.toBe(bg);
});

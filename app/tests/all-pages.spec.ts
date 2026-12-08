/* ═══════════════════════════════════════════════════════════════
   అన్ని పేజీలు — Playwright పరీక్షలు

   app/ లోని ప్రతి page.tsx ను (dynamic [..] తప్ప) తనంతట తానే కనుక్కుని, ప్రతి పేజీకి:
   • HTTP స్థితి < 400, JavaScript లోపం (pageerror) లేదు
   • పేరు పట్టీ (రత్నాలబాల), మెనూ, footer కనిపిస్తాయి; కనీసం ఒక h1
   • phone వెడల్పు (390px) లో అడ్డంగా జరిగే (horizontal overflow) సమస్య లేదు
   • ప్రతి img కి alt ఉంది (అలంకార బొమ్మలకు alt="")
   కొత్త పేజీ పెడితే ఇక్కడ ఏమీ మార్చనక్కర్లేదు.
   ═══════════════════════════════════════════════════════════════ */

import { expect, test } from "@playwright/test";
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP = join(process.cwd(), "app");
/** లాగిన్ కావాల్సినవి / పరీక్షా పేజీలు: విడిగా చూస్తాం */
const SKIP = new Set(["/admin", "/test-lab"]);

function findRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("[") || name.startsWith("_") || name === "api" || name === "tests" || name === "components") continue;
      out.push(...findRoutes(full));
    } else if (name === "page.tsx" || name === "page.ts" || name === "page.jsx" || name === "page.js") {
      const rel = relative(APP, dir).split(sep).filter((p) => !p.startsWith("(")).join("/");
      out.push(`/${rel}`);
    }
  }
  return out;
}

const ROUTES = findRoutes(APP)
  .filter((r) => !SKIP.has(r))
  .sort();

test("app లో పేజీలు దొరికాయి", () => {
  expect(ROUTES.length).toBeGreaterThan(20);
  expect(ROUTES).toContain("/");
});

for (const path of ROUTES) {
  test.describe(`పేజీ ${path}`, () => {
    test("తెరుచుకుంటుంది, లోపాలు లేవు, ముఖ్య భాగాలు ఉన్నాయి", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(res, "స్పందన లేదు").not.toBeNull();
      expect(res!.status(), "HTTP లోపం").toBeLessThan(400);

      await expect(page.locator(".rb-brand")).toBeVisible();
      await expect(page.locator(".rb-brand__name")).toContainText("రత్నాలబాల");
      await expect(page.locator("header, nav").first()).toBeVisible();
      await expect(page.locator("footer.rb-foot")).toBeAttached();
      await expect(page.locator("h1").first()).toBeAttached({ timeout: 15_000 });

      // అలంకార బొమ్మలకూ alt ఉండాలి (alt="" సరే)
      const noAlt = await page.locator("img:not([alt])").count();
      expect(noAlt, "alt లేని బొమ్మలు").toBe(0);

      await page.waitForTimeout(500);
      expect(errors, "JavaScript లోపాలు").toEqual([]);
    });

    test("phone లో అడ్డంగా జరగదు", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, "పేజీ తెర కంటే వెడల్పుగా ఉంది").toBeLessThanOrEqual(1);
    });
  });
}

test("తెలియని పేజీకి 404", async ({ page }) => {
  const res = await page.goto("/ee-page-ledu-12345");
  expect(res!.status()).toBe(404);
});

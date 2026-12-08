/* అక్షరమాల పేజీ — Playwright పరీక్షలు

   • పేజీ రూపం (శీర్షిక, గుంపు బటన్లు, వెతుకు పెట్టె, స్వరం ఎంపిక) — ఎప్పుడూ నడుస్తాయి
   • అక్షరాల కార్డులు Python API (/api/main) నుంచి వస్తాయి. API లేని చోట (ఉదా: next start మాత్రమే)
     "మొత్తం: 0" వస్తుంది — అప్పుడు ఆ పరీక్షలు skip అవుతాయి; live site పై పూర్తిగా నడుస్తాయి:
       TEST_BASE_URL=https://ratnalabala.vercel.app npx playwright test aksharamala */

import { expect, test, type Page } from "@playwright/test";

const SEARCH = "అక్షరం లేదా పదం వెతకండి…";

async function totalCount(page: Page): Promise<number> {
  const chip = page.getByText(/మొత్తం:\s*\d+/).first();
  await expect(chip).toBeVisible({ timeout: 15_000 });
  const read = async () => Number((await chip.textContent())?.match(/\d+/)?.[0] ?? 0);
  // డేటా వచ్చేదాకా ఆగుతాం (API లేకపోతే 10 సెకన్ల తర్వాత 0)
  await expect.poll(read, { timeout: 10_000 }).toBeGreaterThan(0).catch(() => {});
  return read();
}

test.describe("అక్షరమాల", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/aksharamala");
  });

  test("శీర్షిక, వెతుకు పెట్టె, గుంపు బటన్లు", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "అక్షరమాల" })).toBeVisible();
    await expect(page.getByPlaceholder(SEARCH)).toBeVisible();
    for (const name of ["అన్నీ", "అచ్చులు", "హల్లులు"]) {
      await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    }
  });

  test("గుంపు మార్చితే మొత్తం సంఖ్య చూపిస్తుంది", async ({ page }) => {
    for (const name of ["అచ్చులు", "హల్లులు", "అన్నీ"]) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByText(/మొత్తం:\s*\d+/).first()).toBeVisible();
    }
  });

  test("స్వరం ఎంపిక: స్త్రీ ⇄ మగ", async ({ page }) => {
    // గుంపు బటన్లు మాత్రమే (కార్డులపై "అ వినండి (స్త్రీ స్వరం)" బటన్లు కాదు)
    const female = page.getByRole("button", { name: /^\S*\s*స్త్రీ స్వరం$/ });
    const male = page.getByRole("button", { name: /^\S*\s*మగ స్వరం$/ });
    // React లోడ్ (hydration) అయ్యేదాకా మొదటి నొక్కు పని చేయకపోవచ్చు — అందుకే toPass
    await expect(async () => {
      await female.click();
      await expect(female).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(async () => {
      await male.click();
      await expect(male).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
  });

  test("వెతకడం: దొరకనిది అయితే సందేశం, తుడిచేస్తే మళ్ళీ అన్నీ", async ({ page }) => {
    const all = await totalCount(page);
    test.skip(all === 0, "అక్షరాల డేటా (Python API) లేదు");
    const box = page.getByPlaceholder(SEARCH);
    await box.fill("zzzz");
    await expect(page.getByText("క్షమించండి! ఏమీ దొరకలేదు.")).toBeVisible();
    await box.fill("");
    await expect.poll(() => totalCount(page)).toBe(all);
  });

  test("ఒక అక్షరం వెతికితే ఫలితాలు వస్తాయి", async ({ page }) => {
    const all = await totalCount(page);
    test.skip(all === 0, "అక్షరాల డేటా (Python API) లేదు");
    await page.getByPlaceholder(SEARCH).fill("అ");
    await expect.poll(() => totalCount(page)).toBeGreaterThan(0);
    await expect(page.locator("body")).not.toContainText("undefined");
  });

  test("పేజీ వాడుతున్నప్పుడు JavaScript లోపాలు లేవు", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.reload();
    await page.getByPlaceholder(SEARCH).fill("అ");
    await page.getByRole("button", { name: "హల్లులు", exact: true }).click();
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
  });
});

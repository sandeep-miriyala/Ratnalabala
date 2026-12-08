/* ముంగిలి, పేరు పట్టీ, footer, admin login — పనితీరు పరీక్షలు (Playwright) */

import { expect, test } from "@playwright/test";

const TE_DIGIT = /[౦-౯]/;

test.describe("పేరు పట్టీ (ప్రతి పేజీ పైన)", () => {
  test("త్రివర్ణ ఉపశీర్షిక, తెలుగు గడియారం, పాఠం, పేజీ వేగం", async ({ page }) => {
    await page.goto("/");
    const brand = page.locator(".rb-brand");
    await expect(brand.locator(".rb-brand__tag")).toHaveText(/రత్నాలబాల\s*—\s*పద్యాలవాల\s*—\s*భావాలమాల/);
    await expect(brand.locator(".rb-tclock__time")).toHaveText(TE_DIGIT);
    await expect(brand.locator(".rb-brand__lesson")).toContainText("పాఠం");
    await expect(brand.locator(".rb-brand__speed")).toContainText("సెకన్లలో తెరుచుకుంది");
  });

  test("గడియారం నొక్కితే పంచాంగం; అంకెలు మారతాయి, గుర్తుంటాయి", async ({ page }) => {
    await page.goto("/");
    const pop = page.getByRole("dialog", { name: /తెలుగు గడియారం/ });
    // React లోడ్ (hydration) అయ్యేదాకా మొదటి నొక్కు పని చేయకపోవచ్చు
    await expect(async () => {
      await page.locator(".rb-tclock").click();
      await expect(pop).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(pop).toContainText("ఘడియలు");
    await expect(pop).toContainText("నక్షత్రం");
    await pop.getByRole("button", { name: /English అంకెలు/ }).click();
    await expect(pop.locator(".rb-tclock-pop__time")).not.toHaveText(TE_DIGIT);
    await page.keyboard.press("Escape");
    await expect(pop).toBeHidden();
    await page.reload();
    await expect(page.locator(".rb-tclock__time")).not.toHaveText(TE_DIGIT);
  });

  test("ర గుర్తు ముంగిలికి తీసుకెళ్తుంది", async ({ page }) => {
    await page.goto("/sametalu");
    await page.locator(".rb-brand__home").click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("ముంగిలి", () => {
  test("ఉపశీర్షిక, పద్యం marquee ఆపవచ్చు", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".rb-hh__sub")).toHaveText("చదవండి · వినండి · నేర్చుకోండి · పంచుకోండి");
    const marquee = page.locator(".rb-hh__marquee");
    await expect(marquee).toContainText("కలిసిపోయె తేట తెలుగునందు");
    await expect(async () => {
      await page.getByRole("button", { name: "పద్యం కదలిక ఆపు" }).click();
      await expect(marquee).toHaveClass(/is-paused/, { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
  });

  test("సంగీతం బటన్: నొక్కితే మొదలు, మళ్ళీ నొక్కితే ఆగుతుంది", async ({ page }) => {
    // headless browser లో శబ్దం ఉండదు: play() ని నమ్మకంగా పని చేసేలా చేస్తాం
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = function () {
        return Promise.resolve();
      };
    });
    await page.goto("/");
    await expect(async () => {
      await page.getByRole("button", { name: "సంగీతం వినండి" }).click();
      await expect(page.getByRole("button", { name: "సంగీతం ఆపండి" })).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await page.getByRole("button", { name: "సంగీతం ఆపండి" }).click();
    await expect(page.getByRole("button", { name: "సంగీతం వినండి" })).toHaveAttribute("aria-pressed", "false");
  });

  test("బొమ్మలతో తెలుగు: బొమ్మ నొక్కితే సరళమైన ఆట ఇదే పేజీలో", async ({ page }) => {
    await page.goto("/");
    const cards = page.locator(".rb-pics__card");
    await expect(cards.first()).toBeAttached({ timeout: 15_000 });
    expect(await cards.count()).toBeGreaterThanOrEqual(16);
    await expect(async () => {
      await page.getByRole("button", { name: "బొమ్మల కదలిక ఆపు" }).click();
      await expect(page.locator(".rb-pics__view")).toHaveClass(/is-paused/, { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    // కనిపిస్తున్న మధ్య బొమ్మ
    const word = await page.evaluate(() => {
      const v = document.querySelector(".rb-pics__view")!.getBoundingClientRect();
      const el = document.elementFromPoint(v.left + v.width / 2, v.top + v.height / 2)!.closest<HTMLButtonElement>(".rb-pics__card")!;
      el.click();
      return el.querySelector("span")!.textContent!;
    });
    const game = page.locator(".rb-pgame");
    await expect(game).toBeVisible();
    await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
    // Ask AI, సంగీతం లాంటి అదనపు విషయాలు లేవు
    await expect(game.locator("textarea, input")).toHaveCount(0);
    const choices = game.locator(".rb-pgame__choice");
    await expect(choices).toHaveCount(3);
    await expect(choices.filter({ hasText: word })).toHaveCount(1);
    // తప్పు ఎంపిక → ఎరుపు; సరైనది → ఆకుపచ్చ + పదం పెద్దగా
    const wrong = choices.filter({ hasNotText: word }).first();
    await wrong.click();
    await expect(wrong).toHaveClass(/is-wrong/);
    await choices.filter({ hasText: word }).click();
    await expect(choices.filter({ hasText: word })).toHaveClass(/is-right/);
    await expect(game.locator(".rb-pgame__word")).toHaveText(word);
    await game.getByRole("button", { name: "తర్వాతి బొమ్మ" }).click();
    await expect(game.locator(".rb-pgame__count")).toContainText("2 /");
    await game.getByRole("button", { name: "ఆట మూసివేయండి" }).click();
    await expect(game).toHaveCount(0);
  });

  test("వేరే బొమ్మలు చూపించు బటన్", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".rb-pics__card").first()).toBeAttached({ timeout: 15_000 });
    const before = await page.locator(".rb-pics__card span").allTextContents();
    await page.getByRole("button", { name: "వేరే బొమ్మలు చూపించు" }).click();
    const after = await page.locator(".rb-pics__card span").allTextContents();
    expect(after.join()).not.toEqual(before.join());
  });

  test("పోస్టర్ అంకెలు ఎంపిక గుర్తుంటుంది", async ({ page }) => {
    await page.goto("/");
    const en = page.getByRole("radio", { name: /English 1 2 3/ });
    await en.scrollIntoViewIfNeeded();
    await expect(async () => {
      await en.click();
      await expect(en).toHaveAttribute("aria-checked", "true", { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await page.reload();
    await expect(page.getByRole("radio", { name: /English 1 2 3/ })).toHaveAttribute("aria-checked", "true");
  });

  test("కిందికి / పైకి బటన్లు", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "పేజీ చివరికి వెళ్ళండి" }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    await page.getByRole("button", { name: "పేజీ పైకి వెళ్ళండి" }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
  });
});

test.describe("footer", () => {
  test("చిన్నగా: ఒక్క వరుస లింకులు + కింది వరుస", async ({ page }) => {
    await page.goto("/");
    const foot = page.locator("footer.rb-foot");
    await expect(foot.locator(".rb-foot__nav a")).toHaveCount(7);
    await expect(foot).toContainText("యుక్తిశాల AI");
    const box = await foot.boundingBox();
    expect(box!.height, "footer మరీ ఎత్తుగా ఉంది").toBeLessThan(160);
  });
});

test.describe("PWA, favicon", () => {
  test("manifest లో రత్నాలబాల పుస్తకం icons", async ({ request }) => {
    const m = await (await request.get("/manifest.json")).json();
    expect(m.short_name).toBe("రత్నాలబాల");
    const purposes = m.icons.map((i: { purpose?: string }) => i.purpose);
    expect(purposes).toEqual(expect.arrayContaining(["any", "maskable", "monochrome"]));
    for (const icon of m.icons) {
      const r = await request.get(icon.src);
      expect(r.status(), icon.src).toBe(200);
      expect(r.headers()["content-type"]).toContain("image/png");
    }
  });

  test("favicon, apple icon పని చేస్తాయి", async ({ page, request }) => {
    await page.goto("/");
    for (const sel of ['link[rel="icon"]', 'link[rel="apple-touch-icon"]', 'link[rel="manifest"]']) {
      const href = await page.locator(sel).first().getAttribute("href");
      expect(href, sel).toBeTruthy();
      expect((await request.get(href!)).status(), href!).toBe(200);
    }
    expect((await request.get("/favicon.ico")).status()).toBe(200);
  });
});

test.describe("admin login", () => {
  test("username ముందే నింపి ఉండదు, password చూపించు పని చేస్తుంది", async ({ page }) => {
    await page.goto("/admin/login");
    const user = page.getByLabel(/Username/);
    const pass = page.getByLabel(/Password/).first();
    await expect(user).toHaveValue("");
    await expect(pass).toHaveAttribute("type", "password");
    await expect(async () => {
      await page.getByRole("button", { name: "Password చూపించు" }).click();
      await expect(pass).toHaveAttribute("type", "text", { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
  });
});

test.describe("మెనూ, సహాయం బటన్", () => {
  test("పెద్ద మెనూ: ఏ గుంపు నొక్కినా అన్ని గుంపులు ఒకేసారి", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const mega = page.getByRole("navigation", { name: "అన్ని మాలలు" });
    await expect(async () => {
      await page.getByRole("button", { name: /పద్యాలు/ }).first().click();
      await expect(mega).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(mega.locator("section")).toHaveCount(6);
    await expect(mega.locator("section.is-focus h2")).toContainText("పద్యాలు");
    // మాల మీద mouse ఉంచితే దాని పూర్తి వివరణ కింది పట్టీలో
    await mega.getByRole("link", { name: /కథామాల/ }).hover();
    await expect(page.locator("#rb-mega-peek")).toContainText("కథామాల");
    await mega.getByRole("link", { name: /సామెతలమాల/ }).click();
    await expect(page).toHaveURL(/\/sametalu/);
  });

  test("ప్రతి మెనూ గుంపులో గరిష్ఠం 5", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(async () => {
      await page.getByRole("button", { name: /మెనూ/ }).click();
      await expect(page.locator(".rb-drawer__group").first()).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    const groups = page.locator(".rb-drawer__group");
    expect(await groups.count()).toBeGreaterThanOrEqual(6);
    for (const g of await groups.all()) {
      expect(await g.locator("a").count()).toBeLessThanOrEqual(5);
    }
  });

  test("సహాయం వీడియో బటన్ 10 సెకన్ల తర్వాత చిన్నదవుతుంది", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const btn = page.locator(".rb-help__btn");
    await expect(btn).toBeVisible({ timeout: 15_000 });
    await expect(btn).toContainText("సహాయం");
    await page.clock.fastForward(11_000);
    await expect(btn).toHaveClass(/is-small/);
    await expect(btn).toHaveAttribute("aria-label", "సహాయం వీడియో");
  });
});

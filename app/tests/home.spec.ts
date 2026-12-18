/* ముంగిలి, పేరు పట్టీ, footer, admin login — పనితీరు పరీక్షలు (Playwright) */

import { expect, test } from "@playwright/test";

const TE_DIGIT = /[౦-౯]/;

test.describe("పేరు పట్టీ (ప్రతి పేజీ పైన)", () => {
  test("త్రివర్ణ ఉపశీర్షిక, తెలుగు గడియారం, పాఠం; పేజీ వేగం ?debug=1 తో మాత్రమే", async ({ page }) => {
    await page.goto("/");
    const brand = page.locator(".rb-brand");
    await expect(brand.locator(".rb-brand__tag")).toHaveText(/రత్నాలబాల\s*—\s*పద్యాలవాల\s*—\s*భావాలమాల/);
    await expect(brand.locator(".rb-tclock__time")).toHaveText(TE_DIGIT);
    await expect(brand.locator(".rb-brand__lesson")).toContainText("పాఠం");
    // పేజీ వేగం పాఠకులకు కనిపించదు; ?debug=1 తో మాత్రమే
    await expect(brand.locator(".rb-brand__speed")).toHaveCount(0);
    await page.goto("/?debug=1");
    await expect(page.locator(".rb-brand__speed")).toContainText("సెకన్లలో తెరుచుకుంది", { timeout: 10_000 });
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
  test("ప్రాజెక్టు గురించి + చిన్నగా: ఒక్క వరుస లింకులు + కింది వరుస", async ({ page }) => {
    await page.goto("/");
    const foot = page.locator("footer.rb-foot");
    await expect(foot.locator(".rb-foot__nav a")).toHaveCount(9);
    await expect(foot).toContainText("యుక్తిశాల AI");
    await expect(foot.locator(".rb-foot__about")).toContainText("ప్రకటనలు లేవు");
    // "గురించి" భాగం తప్ప మిగతా footer చిన్నగానే
    const box = await foot.boundingBox();
    const about = await foot.locator(".rb-foot__about").boundingBox();
    expect(box!.height - about!.height, "footer మరీ ఎత్తుగా ఉంది").toBeLessThan(190);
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
    await expect(page.getByRole("button", { name: "లోపలికి వెళ్ళండి" })).toBeDisabled();
    await user.fill("sandeep");
    await pass.fill("x");
    await expect(page.getByRole("button", { name: "లోపలికి వెళ్ళండి" })).toBeEnabled();
    await expect(page.getByRole("link", { name: /సైట్‌కు తిరిగి/ })).toHaveAttribute("href", "/");
  });
});

test.describe("ముంగిలి సరళంగా", () => {
  test("మాలలు 7 గుంపులుగా, పేర్లు మాత్రమే", async ({ page }) => {
    await page.goto("/");
    const groups = page.locator(".rb-mala-group");
    await expect(groups).toHaveCount(7);
    await expect(page.locator(".rb-mala-chip")).toHaveCount(29);
    // అంకెల పట్టీ (CountUpStats) తిరిగి హోమ్‌పేజీలో చూపిస్తున్నాం — ఒక్క స్ట్రిప్ మాత్రమే ఉండాలి.
    await expect(page.locator(".rb-countup")).toHaveCount(1);
  });

  test("ఈ రోజు పాఠం: మొదట 5 భాగాలు, నొక్కితే అన్నీ", async ({ page }) => {
    await page.goto("/");
    const rows = page.locator("#rb-lesson-list > li");
    await expect(rows).toHaveCount(5, { timeout: 20_000 });
    const more = page.getByRole("button", { name: /ఇంకా \d+ భాగాలు చూడండి/ });
    await more.click();
    expect(await rows.count()).toBeGreaterThan(5);
    await expect(page.getByRole("button", { name: "తక్కువగా చూపించు" })).toHaveAttribute("aria-expanded", "true");
  });

  test("కింద Android యాప్ (APK) డౌన్‌లోడ్ link", async ({ page, request }) => {
    await page.goto("/");
    const apk = page.locator("footer").getByRole("link", { name: /Android యాప్ \(APK\)/ });
    await expect(apk).toHaveAttribute("href", "/app-release-signed.apk");
    await expect(apk).toHaveAttribute("download", "ratnalabala.apk");
    const r = await request.head("/app-release-signed.apk");
    expect(r.status()).toBe(200);
  });
});

test.describe("పంచాంగం: నా ప్రదేశం", () => {
  test.use({ permissions: ["geolocation"], geolocation: { latitude: 16.52, longitude: 80.63 } });
  test("బటన్ నొక్కితే దగ్గరి ఊరు పేరుతో", async ({ page }) => {
    await page.goto("/panchangam");
    await page.getByRole("button", { name: /నా ప్రదేశం/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "విజయవాడ దగ్గర" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".rb-pan-city select")).toHaveValue("__me");
    // మళ్ళీ నొక్కవచ్చు
    await expect(page.getByRole("button", { name: /నా ప్రదేశం/ })).toBeEnabled();
  });
});

test.describe("మెనూ, సహాయం బటన్", () => {
  test("గుంపు మెనూ: నొక్కిన గుంపు మాలలు మాత్రమే, బటన్ కిందే", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "పద్యాలు మాలలు" });
    await expect(async () => {
      await page.locator(".rb-nav__desktop").getByRole("button", { name: /పద్యాలు/ }).click();
      await expect(menu).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(menu.locator(".rb-dd__link")).toHaveCount(5);
    // ప్రతి మాలకు పూర్తి వివరణ
    await expect(menu.locator(".rb-dd__intro").first()).not.toBeEmpty();
    // వేరే గుంపుల మాలలు ఇందులో లేవు
    await expect(menu.getByRole("link", { name: /కథామాల/ })).toHaveCount(0);
    // బాణం కింది కీ తో తర్వాతి మాలకు
    await page.keyboard.press("ArrowDown");
    await expect(menu.locator(".rb-dd__link").nth(1)).toBeFocused();
    await menu.getByRole("link", { name: /శతకాలమాల/ }).click();
    await expect(page).toHaveURL(/\/shatakamu/);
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

test.describe("Google తో ప్రవేశం (ఐచ్ఛికం)", () => {
  const me = (user: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ enabled: true, user }) });

  test("ప్రవేశించని వారికి: పై పట్టీలో ఒకే బటన్, ఇదే పేజీకి తిరిగి వచ్చేలా", async ({ page }) => {
    await page.route("**/api/main?endpoint=user_me", (r) => r.fulfill(me(null)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/panchangam");
    const btn = page.locator(".rb-nav__desktop").getByRole("link", { name: /ప్రవేశ/ });
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("href", /\/api\/auth\/google\/start\?next=%2Fpanchangam/);
    // ఫోన్‌లో కూడా పైనే చిన్న "ప్రవేశం" బటన్
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".rb-nav__compact-tools").getByRole("link", { name: "ప్రవేశం" })).toBeVisible();
  });

  test("ప్రవేశించిన వారికి: పేరు, బయటకు, ఖాతా తొలగింపు (రెండు దశల్లో)", async ({ page }) => {
    let signedIn = true;
    await page.route("**/api/main?endpoint=user_me", (r) => r.fulfill(me(signedIn ? { name: "సుధ", email: "sudha@example.com", picture: "", since: "", logins: 2 } : null)));
    await page.route("**/api/main?endpoint=user_logout", (r) => {
      signedIn = false;
      return r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator(".rb-nav__desktop").getByRole("button", { name: /సుధ/ }).click();
    await expect(page.getByText("sudha@example.com")).toBeVisible();
    await page.getByRole("button", { name: "నా ఖాతా తొలగించు" }).click();
    await expect(page.getByRole("button", { name: "అవును, తొలగించు" })).toBeVisible();
    await page.getByRole("button", { name: "వద్దు" }).click();
    await page.getByRole("button", { name: "బయటకు వెళ్ళండి" }).click();
    await expect(page.locator(".rb-nav__desktop").getByRole("link", { name: /ప్రవేశ/ })).toBeVisible();
  });

  test("Google నుంచి తిరిగి వచ్చాక ఒక్క మాట, URL శుభ్రం", async ({ page }) => {
    await page.route("**/api/main?endpoint=user_me", (r) => r.fulfill(me(null)));
    await page.goto("/geeta?login=failed");
    await expect(page.getByRole("status").filter({ hasText: "ప్రవేశం కాలేదు" })).toBeVisible();
    await expect(page).toHaveURL(/\/geeta$/);
  });
});

test.describe("నా పేజీ (ప్రవేశించాక)", () => {
  const user = { name: "సీత రామ", first_name: "సీత", last_name: "రామ", email: "sita@example.com", picture: "", has_photo: false, since: "2026-12-01 10:00:00+00", logins: 4, settings: {} };

  test("ప్రవేశించని వారికి: Google బటన్ ఇదే పేజీకి తిరిగి", async ({ page }) => {
    await page.route("**/api/main?endpoint=user_me", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ enabled: true, user: null }) }));
    await page.goto("/naa-peji");
    await expect(page.getByRole("heading", { name: "నా పేజీ" })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /Google తో ప్రవేశించండి/ })).toHaveAttribute("href", /next=%2Fnaa-peji/);
  });

  test("పేరు, నాలుగు పెట్టెలు; settings ఖాతాలో దాచడం; పదం తెలుగులోనే", async ({ page }) => {
    let saved: unknown = null;
    await page.route("**/api/main?endpoint=user_me", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ enabled: true, user }) }));
    await page.route("**/api/main?endpoint=user_pictures", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"pictures":[]}' }));
    await page.route("**/api/main?endpoint=user_settings", async (r) => {
      saved = JSON.parse(r.request().postData() || "{}");
      await r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    });
    await page.goto("/naa-peji");
    await expect(page.getByRole("heading", { name: "నమస్కారం, సీత!" })).toBeVisible();
    await expect(page.getByText("సీత రామ · sita@example.com")).toBeVisible();
    for (const h of ["నా ఫోటో", "నా అక్షరాలు, రంగు", "పదం కోసం బొమ్మ పంపండి", "నా ఖాతా"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();

    await page.getByRole("button", { name: /చీకటి/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /నా ఖాతాలో దాచు/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "దాచాం" })).toBeVisible();
    expect((saved as { settings: { theme: string } }).settings.theme).toBe("dark");

    await page.getByLabel("పదం (తెలుగులో)").fill("cow");
    await expect(page.getByText("తెలుగు అక్షరాలు మాత్రమే.")).toBeVisible();
    await expect(page.getByRole("button", { name: /పంపండి/ })).toBeDisabled();
  });
});

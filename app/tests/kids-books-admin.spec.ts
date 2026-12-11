import { test, expect } from "@playwright/test";

/* కొత్త మాలలు: ఆటలమాల, అంకెలమాల, పుస్తకమాల, గుణింతం పూర్తిగా వినడం, కొత్త admin dashboard.
   /api/tts ను ఇక్కడ ఆపేస్తాం (internet లేకుండా); శబ్దం లేకపోయినా అన్నీ పనిచేయాలి. */

test.beforeEach(async ({ page }) => {
  await page.route("**/api/tts", (r) => r.fulfill({ status: 503, body: "off" }));
});

test.describe("అంకెలమాల", () => {
  test("అంకె రాయగానే తెలుగు అంకె, మాట", async ({ page }) => {
    await page.goto("/ankelamala");
    const input = page.getByRole("textbox");
    await input.fill("125");
    await expect(page.locator(".rb-num__te")).toHaveText("౧౨౫");
    await expect(page.locator(".rb-num__words")).toHaveText("నూట ఇరవై ఐదు");
    await input.fill("150000");
    await expect(page.locator(".rb-num__words")).toHaveText("లక్షా యాభై వేలు");
    await expect(page.locator(".rb-num__en")).toHaveText("1,50,000");
    await input.fill("౧౦");
    await expect(page.locator(".rb-num__words")).toHaveText("పది");
    await input.fill("abc");
    await expect(page.getByText(/అంకెలు మాత్రమే రాయండి/)).toBeVisible();
    await expect(page.locator(".rb-num__chart button")).toHaveCount(100);
  });
});

test.describe("ఆటలమాల", () => {
  test("మూడు ఆటలు, స్థాయి 1 మాత్రమే తెరిచి; అక్షరాల ఆట 10 ప్రశ్నలు ఆడితే ఫలితం", async ({ page }) => {
    await page.goto("/aatalu");
    for (const h of ["బొమ్మలతో ఆట", "అక్షరాలతో ఆట", "అంకెలతో ఆట"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();
    await expect(page.getByRole("button", { name: /స్థాయి 2: అచ్చులు \(4\) \(మూసి ఉంది\)/ })).toBeDisabled();
    await page.getByRole("button", { name: /స్థాయి 1: అచ్చులు \(3\)/ }).click();
    await expect(page.getByText("విన్న అక్షరం ఏది?")).toBeVisible();
    for (let i = 0; i < 10; i++) {
      await page.locator(".rb-kg__choice:not([disabled])").first().click();
      await page.waitForTimeout(2300);
    }
    await expect(page.getByRole("button", { name: "మళ్ళీ ఆడండి" })).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "ఆటలు" }).click();
    await expect(page.getByRole("heading", { name: "ఆటలమాల" })).toBeVisible();
  });
});

test.describe("పుస్తకమాల", () => {
  test("పుస్తకం తెరిస్తే పాఠం, పేజీలు, మొత్తం వినండి బటన్", async ({ page }) => {
    await page.goto("/pustakamala");
    const books = page.locator(".rb-pk__book");
    await expect(books).toHaveCount(4);
    await books.filter({ hasText: "కృత్రిమ మేధా" }).click();
    await expect(page.getByRole("button", { name: /మొత్తం పుస్తకం వినండి/ })).toBeVisible();
    await expect(page.locator(".rb-pk__page")).toContainText("తెలుగు");
    await expect(page.getByText(/పేజీ 1 \/ \d+/)).toBeVisible();
    await page.getByRole("button", { name: /తర్వాతి/ }).click();
    await expect(page.getByText(/పేజీ 2 \/ \d+/)).toBeVisible();
    await expect(page.getByRole("button", { name: /పేజీ 2 నుంచి వినండి/ })).toBeVisible();
  });
});

test.describe("గుణింతమాల", () => {
  test("అన్ని గుణింతాలూ పూర్తిగా వినండి బటన్, గొంతు ఎంపిక", async ({ page }) => {
    await page.goto("/guninta");
    await expect(page.getByRole("button", { name: "అన్ని గుణింతాలూ పూర్తిగా వినండి" })).toBeVisible();
    await page.getByRole("button", { name: "మగ స్వరం" }).click();
    await expect(page.getByRole("button", { name: "మగ స్వరం" })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("Admin dashboard (కొత్తది)", () => {
  const dash = {
    username: "sandeep", days: 30,
    activity_summary: { events: 900, page_views: 640, session_starts: 120, sessions: 150, failures: 4 },
    session_summary: { sessions: 150, open_sessions: 3, page_views: 640, average_duration_seconds: 265 },
    previous_summary: { page_views: 500, sessions: 170, failures: 2 },
    table_counts: { activity_rows: 12000 },
    top_events: [{ event_name: "page_view", count: 640 }],
    top_pages: [{ page_path: "/", count: 300 }],
    daily: [{ day: "2026-12-10", events: 10, page_views: 8, sessions: 3 }],
    devices: [{ device: "phone", sessions: 100 }],
    recent_activity: [], recent_sessions: [], google_login: true,
    user_summary: { users: 2, new_users: 1, logins: 5, active_users: 1, pending_pictures: 1 },
    recent_users: [{ user_id: 1, first_name: "సీత", last_name: "రామ", email: "sita@example.com", login_count: 4, pictures: 1, last_login_at: "2026-12-11 08:00:00+00", created_at: "2026-12-01 08:00:00+00", device: "phone" },
                   { user_id: 2, first_name: "రవి", last_name: "కుమార్", email: "ravi@example.com", login_count: 1, pictures: 0, last_login_at: "2026-12-10 08:00:00+00", created_at: "2026-12-10 08:00:00+00", device: "desktop" }],
    user_pictures: [{ picture_id: 7, word: "ఆవు", status: "pending", created_at: "2026-12-11 08:00:00+00", bytes: 20000, email: "sita@example.com", sender: "సీత రామ" }],
    alerts: [{ level: "good", text: "పేజీ చూపులు 28% పెరిగాయి (500 → 640)." }],
  };

  test("అంకెలు, హెచ్చరికలు, 4 tabs, వాడుకరుల పట్టిక, AI", async ({ page }) => {
    await page.route("**/api/main?endpoint=admin_dashboard**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(dash) }));
    await page.route("**/api/main?endpoint=admin_ai", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: "ఈ కాలంలో 150 సందర్శనలు." }) }));
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Ratnalabala admin" })).toBeVisible();
    await expect(page.getByText("పేజీ చూపులు 28% పెరిగాయి")).toBeVisible();
    await expect(page.getByText("▲ 28% vs previous")).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(4);
    await page.getByRole("button", { name: "Summary of last 30 days" }).click();
    await expect(page.getByText("ఈ కాలంలో 150 సందర్శనలు.")).toBeVisible();

    await page.getByRole("tab", { name: "People" }).click();
    const table = page.locator(".ad-table table");
    await expect(table.locator("tbody tr")).toHaveCount(2);
    await page.getByRole("searchbox").fill("ravi");
    await expect(table.locator("tbody tr")).toHaveCount(1);
    await expect(table).toContainText("కుమార్");

    await page.getByRole("tab", { name: /Pictures/ }).click();
    await expect(page.locator(".ad-pic")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Download" })).toHaveAttribute("href", /download=1/);
  });

  test("ప్రవేశం లేకపోతే login పేజీకి; 'గుర్తుంచు' ఎంపిక ఉంది", async ({ page }) => {
    await page.route("**/api/main?endpoint=admin_dashboard**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: '{"error":"Please sign in again."}' }));
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("checkbox", { name: /30 రోజులు గుర్తుంచు/ })).toBeChecked();
  });
});

test.describe("అడుగు భాగం, గురించి", () => {
  test("ప్రాజెక్టు గురించి, Admin, నా పేజీ links; /gurinchi లో అన్ని మాలలు", async ({ page }) => {
    await page.goto("/");
    const foot = page.locator("footer");
    await expect(foot.getByRole("heading", { name: /గురించి/ })).toBeVisible();
    await expect(foot.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
    await expect(foot.getByRole("link", { name: "నా పేజీ" })).toHaveAttribute("href", "/naa-peji");
    await page.goto("/gurinchi");
    await expect(page.getByRole("heading", { name: /ఏమేమి ఉన్నాయి\? \(29 మాలలు\)/ })).toBeVisible();
  });

  test("Google ప్రవేశ బటన్ జవాబు రాకముందే కనిపిస్తుంది", async ({ page }) => {
    await page.route("**/api/main?endpoint=user_me", async (r) => {
      await new Promise((res) => setTimeout(res, 3000));
      await r.fulfill({ status: 200, contentType: "application/json", body: '{"enabled":true,"user":null}' });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator(".rb-nav__desktop").getByRole("link", { name: /ప్రవేశ/ })).toBeVisible({ timeout: 2500 });
  });
});

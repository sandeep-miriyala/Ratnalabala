import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

/* ముంగిలి "ఈ రోజు తెలుగు" → వీడియో: ప్రతి భాగం ఒక slide, తెరపై తెలుగు శాతం, అయ్యాక ముందు చూపు.
   TTS (Edge / Google) పరీక్షలో అందదు — చిన్న నిజమైన mp3 తో అనుకరణ. ffmpeg నిజంగా నడుస్తుంది. */
test("వీడియో: తెలుగు % ప్రగతి, ప్రతి భాగానికి slide, ముందు చూపు", async ({ page }) => {
  test.setTimeout(180_000);
  const ff = join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
  const tone = execFileSync(ff, ["-v", "error", "-f", "lavfi", "-i", "sine=duration=1", "-ar", "24000", "-ac", "1", "-f", "mp3", "pipe:1"]);
  const said: string[] = [];
  await page.route("**/api/tts", async (r) => {
    said.push(JSON.parse(r.request().postData() || "{}").text);
    await r.fulfill({ status: 200, contentType: "audio/mpeg", headers: { "X-TTS-Source": "edge" }, body: tone });
  });
  let slides = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/poem-video")) slides = (r.postDataBuffer()?.toString("latin1").match(/name="page"/g) || []).length;
  });
  await page.goto("/");
  const btn = page.getByRole("button", { name: "వీడియో (మాటతో)" });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  const bar = page.locator(".rb-vprog");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("పూర్తయింది");
  await expect(bar).toContainText(/[౦-౯]+%/); // తెలుగు అంకెలు (పోస్టర్ అంకెలు default తెలుగు)
  await expect(page.locator("#rb-video-preview video")).toBeVisible({ timeout: 150_000 });
  await expect(page.getByRole("heading", { name: /వీడియో సిద్ధం/ })).toBeVisible();
  // మాట: అక్షరం పదంతో, గుణింతం ప్రతి రూపం విడి వాక్యం (కామాల జాబితా కాదు), అంకె అంకెలతో కాదు
  const all = said.join("\n");
  console.log(said.slice(0, 6).join("\n"));
  expect(all).toMatch(/ఈ రోజు అక్షరం, \S+\. ఇది (అచ్చు|హల్లు)\./);
  expect(all).toMatch(/గుణింతం\. \S+\. \S+ా\. \S+ి\./);
  expect(all).not.toMatch(/ఈ రోజు అంకె \d/);
  // పదం: ఇలాంటి పదాలు; కథ: పూర్తి కథ; గుర్తులు (+ · -) మాటలో లేవు
  expect(all).toMatch(/ఇలాంటి పదాలు\./);
  expect(all).toMatch(/కథ, [^.]+\. .{20,}/);
  expect(all).not.toMatch(/[+·]| - /);
  await expect(page.locator("#rb-video-preview").getByRole("button", { name: /WhatsApp లో పంపండి/ })).toBeVisible();
  await expect(page.locator("#rb-video-preview").getByRole("button", { name: "డౌన్‌లోడ్" })).toBeVisible();
  // శీర్షిక + కనీసం 14 భాగాలు + ముగింపు; ప్రతి slide కి ఒక మాట
  expect(slides).toBeGreaterThanOrEqual(16);
  expect(said.length).toBe(slides);
  expect(said.some((t) => /^పద్దెనిమిది|^పదిహేడు|^పదహారు/.test(t))).toBeTruthy();
  expect(said.some((t) => t.includes("తిథి"))).toBeTruthy();
});

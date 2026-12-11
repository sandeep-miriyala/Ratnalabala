/* రత్నాలబాల MCP, రోజూ పాఠం వీడియో, చాట్ కార్డులు — Playwright పరీక్షలు */

import { expect, test, type APIRequestContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const MCP_HEADERS = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" };

async function mcp(request: APIRequestContext, method: string, params: Record<string, unknown> = {}) {
  const res = await request.post("/api/mcp", { headers: MCP_HEADERS, data: { jsonrpc: "2.0", id: 1, method, params } });
  expect(res.status()).toBe(200);
  const body = await res.text();
  const json = body.trim().startsWith("{") ? body : (body.match(/^data: (.*)$/m)?.[1] ?? "{}");
  return JSON.parse(json) as { result?: { tools?: { name: string }[]; content?: { text: string }[] }; error?: unknown };
}
const toolText = async (request: APIRequestContext, name: string, args: Record<string, unknown>) =>
  (await mcp(request, "tools/call", { name, arguments: args })).result?.content?.[0]?.text ?? "";

test.describe("రత్నాలబాల MCP (/api/mcp)", () => {
  test("4 tools ఉన్నాయి", async ({ request }) => {
    const names = ((await mcp(request, "tools/list")).result?.tools ?? []).map((t) => t.name).sort();
    expect(names).toEqual(["aksharam", "padyam", "panchangam", "sametalu"]);
  });

  test("పంచాంగం: తేదీకి తిథి, నక్షత్రం, సంవత్సరం", async ({ request }) => {
    const t = await toolText(request, "panchangam", { date: "2026-01-14" });
    for (const w of ["వారం: బుధవారం", "తిథి:", "నక్షత్రం:", "విశ్వావసు", "సూర్యోదయం"]) expect(t).toContain(w);
  });

  test("సామెతలు, పద్యం, అక్షరం", async ({ request }) => {
    expect(await toolText(request, "sametalu", { word: "ఆవు", limit: 2 })).toMatch(/1\. .*ఆవు/);
    expect(await toolText(request, "padyam", { topic: "ఆకలి" })).toContain("మిరియాల వెంకటరత్నం");
    expect(await toolText(request, "aksharam", { letter: "క" })).toContain("కాకి");
    expect(await toolText(request, "aksharam", { letter: "Z" })).toContain("దొరకలేదు");
  });
});

test.describe("రోజూ పాఠం వీడియో (/api/poem-video)", () => {
  test("JPEG పేజీలు + వాక్యాలు → MP4", async ({ request }) => {
    // చిన్న JPEG (1x1) — నిజమైన పోస్టర్ కాదు, ffmpeg దారి పని చేస్తుందో చూడటానికి
    const jpeg = Buffer.from(
      "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
      "base64",
    );
    const res = await request.post("/api/poem-video", {
      multipart: { page: { name: "p1.jpg", mimeType: "image/jpeg", buffer: jpeg }, text: "ఈ రోజు తెలుగు నేర్చుకుందాం." },
      timeout: 60_000,
    });
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("video/mp4");
    const body = await res.body();
    expect(body.subarray(4, 8).toString()).toBe("ftyp");
  });

  test("ప్రతి పేజీకి దాని భాగాల మాట (3 పేజీలు, 6 వాక్యాలు)", async ({ request }) => {
    const jpeg = Buffer.from(
      "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
      "base64",
    );
    const page = (n: number) => ({ name: `p${n}.jpg`, mimeType: "image/jpeg", buffer: jpeg });
    // Playwright multipart లో ఒకే పేరుతో చాలా fields కోసం FormData
    const form = new FormData();
    [1, 2, 3].forEach((n) => form.append("page", new Blob([page(n).buffer], { type: "image/jpeg" }), `p${n}.jpg`));
    ["ఒకటి. అక్షరం అ.\nరెండు. అంకె ఒకటి.", "అయిదు. సామెత.", "తొమ్మిది. సంధి.\nపది. సమాసం.\nపన్నెండు. తిథి."].forEach((t) => form.append("text", t));
    const res = await request.post("/api/poem-video", { multipart: form, timeout: 90_000 });
    expect(res.status()).toBe(200);
    expect(res.headers()["x-voice"]).toMatch(/^(edge|google|mixed|no)$/);
    expect(res.headers()["x-voice-lines"]).toMatch(/^\d+\/6$/);
    expect((await res.body()).subarray(4, 8).toString()).toBe("ftyp");
  });

  test("browser పంపిన మాట ముక్కలతో: వేగంగా, మాటతో", async ({ request }) => {
    const ff = join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
    const tone = (s: number) => execFileSync(ff, ["-v", "error", "-f", "lavfi", "-i", `sine=duration=${s}`, "-ar", "24000", "-ac", "1", "-f", "mp3", "pipe:1"]);
    const jpeg = Buffer.from(
      "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
      "base64",
    );
    const form = new FormData();
    [1, 2].forEach((n) => form.append("page", new Blob([jpeg], { type: "image/jpeg" }), `p${n}.jpg`));
    [[1, 0], [1.5, 0], [2, 1]].forEach(([s, p], i) => {
      form.append("voice", new Blob([tone(s)], { type: "audio/mpeg" }), `l${i}-edge.mp3`);
      form.append("voicePage", String(p));
    });
    const t = Date.now();
    const res = await request.post("/api/poem-video", { multipart: form, timeout: 60_000 });
    expect(res.status()).toBe(200);
    expect(res.headers()["x-voice"]).toBe("edge");
    expect(res.headers()["x-voice-lines"]).toBe("3/3");
    expect(Date.now() - t).toBeLessThan(20_000);
  });

  test("20 slides (ప్రతి భాగం ఒకటి): yuv420p, 4.5 MB లోపు, slide కి దాని మాట", async ({ request }) => {
    const ff = join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
    const tone = (s: number) => execFileSync(ff, ["-v", "error", "-f", "lavfi", "-i", `sine=duration=${s}`, "-ar", "24000", "-ac", "1", "-f", "mp3", "pipe:1"]);
    // 1080×1920 రంగు slides (నిజమైన పరిమాణం)
    const slide = (i: number) =>
      execFileSync(ff, ["-v", "error", "-f", "lavfi", "-i", `color=c=0x${(0x203040 + i * 0x050505).toString(16)}:s=1080x1920:d=1`, "-frames:v", "1", "-f", "mjpeg", "pipe:1"]);
    const form = new FormData();
    for (let i = 0; i < 20; i++) {
      form.append("page", new Blob([slide(i)], { type: "image/jpeg" }), `s${i + 1}.jpg`);
      form.append("voice", new Blob([tone(i === 7 ? 6 : 1.2)], { type: "audio/mpeg" }), `l${i}-edge.mp3`);
      form.append("voicePage", String(i));
    }
    const res = await request.post("/api/poem-video", { multipart: form, timeout: 120_000 });
    expect(res.status()).toBe(200);
    expect(res.headers()["x-voice-lines"]).toBe("20/20");
    const body = await res.body();
    expect(body.length).toBeLessThan(4_500_000);
    // ffmpeg -i (output లేకుండా) stderr లో stream వివరాలు ఇచ్చి exit 1 అవుతుంది
    const probe = (() => {
      try {
        execFileSync(ff, ["-hide_banner", "-i", "pipe:0"], { input: body, stdio: ["pipe", "pipe", "pipe"] });
        return "";
      } catch (e) {
        return String((e as { stderr?: Buffer }).stderr ?? "");
      }
    })();
    expect(probe).toContain("yuv420p");
    // 20 slides × కనీసం 3 సెకన్లు (8వ దానికి 6 సెకన్ల మాట) ≈ 63 సెకన్లు
    const dur = /Duration: 00:(\d\d):(\d\d)/.exec(probe);
    expect(dur).not.toBeNull();
    expect(Number(dur![1]) * 60 + Number(dur![2])).toBeGreaterThanOrEqual(60);
  });

  test("తప్పు ఫైల్ తిరస్కరిస్తుంది", async ({ request }) => {
    const res = await request.post("/api/poem-video", {
      multipart: { page: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a jpeg") }, text: "అ" },
    });
    expect(res.status()).toBe(400);
  });
});

test.describe("చాట్ జవాబు కార్డులు (json-render)", () => {
  test("ప్రశ్న అడిగితే కార్డు వస్తుంది", async ({ page }) => {
    await page.goto("/");
    const box = page.getByLabel("మీ ప్రశ్న");
    await expect(box).toBeVisible({ timeout: 15_000 });
    await expect(async () => {
      await box.fill("ఒక సామెత చెప్పండి");
      await box.press("Enter");
      await expect(page.locator(".rb-ask-card").first()).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
    await expect(page.locator(".rb-ask-card.is-main")).toHaveCount(1);
    await expect(page.locator(".rb-ask-card__link").first()).toHaveAttribute("href", /\//);
  });
});

test("package.json లో vercel-labs సాధనాలు", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const p of ["mcp-handler", "@json-render/core", "@json-render/react", "ffmpeg-static", "emulate"]) expect(all[p], p).toBeTruthy();
});

test.describe("/api/tts — Svara గొంతు", () => {
  test("Svara అందుబాటులో లేకపోతే అదే రకం Microsoft గొంతు, వేగంగా", async ({ request }) => {
    const started = Date.now();
    const res = await request.post("/api/tts", { data: { text: "నమస్కారం", source: "svara", voice: "female" }, timeout: 60_000 });
    expect(Date.now() - started).toBeLessThan(45_000);
    // పరీక్షల్లో Svara (emulator) ఎప్పుడూ విఫలం → fallback. Internet లేని యంత్రంలో Microsoft/Google కూడా రావు (500).
    expect([200, 500]).toContain(res.status());
    if (res.status() === 200) {
      expect(res.headers()["x-tts-fallback"]).toBe("svara-unavailable");
      expect(res.headers()["x-tts-source"]).toMatch(/^(edge|google)$/);
      expect(res.headers()["content-type"]).toContain("audio/");
    }
  });
});

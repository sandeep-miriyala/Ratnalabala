/* ═══════════════════════════════════════════════════════════════
   రత్నాలబాల MCP server (mcp-handler — vercel-labs)

   Claude, ChatGPT, Cursor లాంటి AI apps రత్నాలబాల నుంచే జవాబు ఇవ్వడానికి:
     URL:  https://ratnalabala.vercel.app/api/mcp   (Streamable HTTP)
   Tools (అన్నీ చదవడానికి మాత్రమే — ఏమీ రాయవు, login లేదు, వాడుకరి సమాచారం సేకరించవు):
     • panchangam      — ఏ తేదీకైనా పంచాంగం (తిథి, నక్షత్రం, వారం, మాసం, సంవత్సరం, సూర్యోదయం, రాహుకాలం)
     • sametalu        — పదం ఇస్తే సామెతలు (సామెతలమాల)
     • padyam          — రత్నాలబాల పద్యం (విషయం పేరుతో, లేదా యాదృచ్ఛికంగా)
     • aksharam        — ఒక అక్షరం, దానితో సులభమైన పదాలు
   ప్రతి జవాబులో రత్నాలబాల లింక్ ఉంటుంది (చదవడానికి / వినడానికి).
   ═══════════════════════════════════════════════════════════════ */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createMcpHandler } from "mcp-handler";
// zod 4.2+ (Standard Schema + JSON Schema) — MCP SDK v2 కి కావాలి; సైట్ మిగతా భాగం zod 3 వాడుతుంది
import { z } from "zod4";
import { calcForDate } from "@/lib/panchangam/engine";
import { CITIES } from "@/lib/tithulu/tithulu";
import { LETTER_WORDS } from "@/lib/letterWords";

const SITE = "https://ratnalabala.vercel.app";
const ROOT = process.cwd();

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

/** పంచాంగం భారత కాలమానంలో (Vercel server UTC లో నడుస్తుంది) */
function inIST<T>(fn: () => T): T {
  const old = process.env.TZ;
  process.env.TZ = "Asia/Kolkata";
  try {
    return fn();
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
}

type Sameta = { id: string; text: string };
let sametaluCache: Sameta[] | null = null;
async function allSametalu(): Promise<Sameta[]> {
  if (sametaluCache) return sametaluCache;
  const dir = join(ROOT, "public", "ssmetalamala");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  const lists = await Promise.all(
    files.map(async (f) => {
      const j = JSON.parse(await readFile(join(dir, f), "utf8")) as { sametalu?: Sameta[] };
      return (j.sametalu ?? []).filter((s) => s.text && s.text.length > 2);
    }),
  );
  return (sametaluCache = lists.flat());
}

type Poem = { title: string; body: string };
let poemsCache: Poem[] | null = null;
async function allPoems(): Promise<Poem[]> {
  if (poemsCache) return poemsCache;
  const dir = join(ROOT, "poems");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md"));
  poemsCache = await Promise.all(
    files.map(async (f) => {
      const raw = await readFile(join(dir, f), "utf8");
      const title = raw.match(/^title:\s*(.+)$/m)?.[1]?.trim() ?? f.replace(/\.md$/, "");
      const body = raw.replace(/^---[\s\S]*?---\s*/, "").trim();
      return { title, body };
    }),
  );
  return poemsCache;
}

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "panchangam",
      {
        title: "తెలుగు పంచాంగం",
        description:
          "Telugu panchangam for a date (default: today in India): vara, tithi with end time, nakshatra, paksha, masa, ritu, ayana, samvatsara, sunrise, sunset, rahu kalam. Answers in Telugu.",
        inputSchema: z.object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("YYYY-MM-DD; leave empty for today (IST)"),
          city: z.string().optional().describe(`City for sunrise/rahu kalam. One of: ${CITIES.map((c) => c.city).join(", ")}`),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ date, city }) => {
        const loc = CITIES.find((c) => c.city === city) ?? CITIES[0];
        const p = inIST(() => {
          const d = date ? new Date(`${date}T12:00:00`) : new Date();
          return calcForDate(new Date(d.getFullYear(), d.getMonth(), d.getDate()), loc.lat, loc.lng);
        });
        return text(
          [
            `పంచాంగం · ${date ?? "ఈ రోజు"} · ${loc.city}`,
            `వారం: ${p.vara}`,
            `తిథి: ${p.paksha} ${p.tithi} (${p.tithiEnd})`,
            `నక్షత్రం: ${p.nak} (${p.nakEnd})`,
            `మాసం: ${p.masa} · ఋతువు: ${p.ritu} · ${p.ayana}`,
            `సంవత్సరం: శ్రీ ${p.samvatsara} నామ సంవత్సరం`,
            `సూర్యోదయం ${p.sunrise} · సూర్యాస్తమయం ${p.sunset}`,
            `రాహుకాలం: ${p.rahuKaal}`,
            `పూర్తి క్యాలెండర్: ${SITE}/panchangam`,
          ].join("\n"),
        );
      },
    );

    server.registerTool(
      "sametalu",
      {
        title: "తెలుగు సామెతలు",
        description: "Search Telugu proverbs (sametalu) from Ratnalabala that contain a Telugu word. Returns up to `limit` proverbs.",
        inputSchema: z.object({
          word: z.string().min(1).max(40).describe("Telugu word, e.g. ఆవు, అన్నం"),
          limit: z.number().int().min(1).max(20).optional(),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ word, limit }) => {
        const hits = (await allSametalu()).filter((s) => s.text.includes(word.trim())).slice(0, limit ?? 8);
        if (!hits.length) return text(`"${word}" ఉన్న సామెత దొరకలేదు. అన్ని సామెతలు: ${SITE}/sametalu`);
        return text([`"${word}" ఉన్న సామెతలు:`, ...hits.map((s, i) => `${i + 1}. ${s.text}`), `ఇంకా: ${SITE}/sametalu`].join("\n"));
      },
    );

    server.registerTool(
      "padyam",
      {
        title: "రత్నాలబాల పద్యం",
        description:
          "A Telugu poem (padyam) by Miriyala Venkataratnam from Ratnalabala. Give a topic word that matches the poem title (e.g. ఆకలి, ఆనందం, దయ), or leave empty for a random one. Lists available titles when not found.",
        inputSchema: z.object({ topic: z.string().max(40).optional() }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ topic }) => {
        const poems = await allPoems();
        const t = topic?.trim();
        const poem = t ? poems.find((p) => p.title === t) ?? poems.find((p) => p.title.includes(t) || t.includes(p.title)) : poems[Math.floor(Math.random() * poems.length)];
        if (!poem) return text(`"${t}" పద్యం లేదు. ఉన్నవి: ${poems.map((p) => p.title).join(", ")}`);
        return text(`${poem.title}\n\n${poem.body}\n\n— మిరియాల వెంకటరత్నం గారు · రత్నాలబాల\nవినండి: ${SITE}/poems`);
      },
    );

    server.registerTool(
      "aksharam",
      {
        title: "తెలుగు అక్షరం",
        description: "Easy Telugu words for one Telugu letter (akshara), for children and learners.",
        inputSchema: z.object({ letter: z.string().min(1).max(3).describe("One Telugu letter, e.g. అ, క") }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ letter }) => {
        const l = LETTER_WORDS[letter.trim()];
        if (!l) return text(`"${letter}" అక్షరం దొరకలేదు. అక్షరాలు: ${Object.keys(LETTER_WORDS).join(" ")}`);
        return text(
          [`అక్షరం: ${letter}`, `${l.inside ? `"${letter}" ఉన్న` : `"${letter}" తో మొదలయ్యే`} పదాలు: ${l.words.join(", ")}`, l.note ?? "", `నేర్చుకోండి: ${SITE}/aksharamala`]
            .filter(Boolean)
            .join("\n"),
        );
      },
    );
  },
  { serverInfo: { name: "ratnalabala", version: "1.0.0" } },
);

export { handler as GET, handler as POST, handler as DELETE };

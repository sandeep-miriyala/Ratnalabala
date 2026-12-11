/* ═══════════════════════════════════════════════════════════════
   రత్నాలబాల Python API కి నకిలీ (emulate — vercel-labs)

   ఎందుకు: GitHub Tests లో Vercel Python function (api/main.py) నడవదు; database, Groq కూడా లేవు.
   అందుకే అక్షరమాల లాంటి పేజీలు "మొత్తం: 0" చూపించి, ఆ పరీక్షలు skip అయ్యేవి.
   ఈ emulator అదే దారులు (/api/main?...) అదే రూపంలో జవాబిస్తుంది — నిజమైన అక్షరాల జాబితాతో:
   api/_aksharamala.py లోని AKSHARALU వరుసలనే చదువుతుంది (రెండు చోట్ల జాబితా పెట్టనక్కర్లేదు).

   నడపడం:  node tests/emulate/ratnalabala-api.mjs          (port 4100, RB_API_EMULATOR_PORT తో మార్చవచ్చు)
   Next.js: RB_API_EMULATOR=http://127.0.0.1:4100 తో build చేస్తే /api/main ఇక్కడికి వస్తుంది (next.config.ts).
   Production లో ఈ env ఉండదు — అక్కడ ఏమీ మారదు.
   ═══════════════════════════════════════════════════════════════ */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createEmulator, defineEmulator } from "emulate";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** api/_aksharamala.py లోని {"id": ..., "type": ..., "letter": ..., ...} వరుసలు (JSON లాగే ఉంటాయి) */
export function loadAksharalu() {
  const src = readFileSync(join(ROOT, "api", "_aksharamala.py"), "utf8");
  const block = src.slice(src.indexOf("AKSHARALU = ["), src.indexOf("\n]", src.indexOf("AKSHARALU = [")));
  return block
    .split("\n")
    .map((l) => l.trim().replace(/,$/, ""))
    .filter((l) => l.startsWith('{"id"'))
    .map((l) => JSON.parse(l.replace(/\bNone\b/g, "null").replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false")));
}

const MAX_PAGE_SIZE = 50;

/** api/_aksharamala.py → filter_and_paginate() లాగే */
export function filterAndPaginate(all, search, type, page, pageSize) {
  search = (search || "").trim();
  pageSize = Math.max(1, Math.min(Number(pageSize) || 20, MAX_PAGE_SIZE));
  const filtered = all.filter(
    (a) => (!search || a.letter.includes(search) || (a.word && a.word.includes(search))) && (type === "all" || !type || a.type === type),
  );
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.max(1, Math.min(Number(page) || 1, pageCount));
  return {
    items: filtered.slice((p - 1) * pageSize, p * pageSize),
    total_count: total,
    page_count: pageCount,
    current_page: p,
    sametalu_matches: [],
  };
}

export const ratnalabalaApi = defineEmulator({
  name: "ratnalabala",
  state: () => ({ aksharalu: loadAksharalu(), tracked: 0, writings: [] }),
  setup({ app, state }) {
    const handle = async (c) => {
      const q = Object.fromEntries(new URL(c.req.url).searchParams);
      const fn = q.__fn;
      const endpoint = q.endpoint;

      if (fn === "aksharamala") {
        if (endpoint === "similar") {
          const clicked = state.aksharalu.find((a) => a.letter === q.letter);
          return c.json({
            clicked: { letter: q.letter, word: q.word || "" },
            same_type: clicked ? state.aksharalu.filter((a) => a.type === clicked.type && a.letter !== q.letter).slice(0, 5) : [],
            related_from_json: [],
            source: "emulator",
          });
        }
        if (endpoint === "ai_words") {
          // Groq బదులు: ఆ అక్షరంతో మొదలయ్యే మన జాబితాలోని పదాలే (నిర్ణీత జవాబు, ప్రతిసారీ ఒకటే)
          const words = state.aksharalu
            .filter((a) => a.word && a.word.startsWith(q.letter) && a.word !== q.word)
            .slice(0, 6)
            .map((a) => ({ word: a.word, meaning_en: "", emoji: "" }));
          return c.json({ letter: q.letter, words });
        }
        return c.json(filterAndPaginate(state.aksharalu, q.search, q.type, q.page, q.page_size));
      }

      if (endpoint === "fonts") {
        return c.json([
          {
            id: "noto-sans-telugu",
            label: "నోటో సాన్స్ తెలుగు",
            value: "Noto Sans Telugu",
            src: [{ url: "/Fonts/NotoSansTelugu-Regular.woff2", format: "woff2" }],
            weight: 400,
            style: "normal",
          },
        ]);
      }

      // Google ప్రవేశం (ఐచ్ఛికం): cookie rb_user=emu ఉంటే ప్రవేశించినట్టు
      if (endpoint === "user_me") {
        const signed = /(?:^|;\s*)rb_user=emu/.test(c.req.header("cookie") || "");
        return c.json({ enabled: true, user: signed ? { name: "పరీక్ష వాడుకరి", first_name: "పరీక్ష", last_name: "వాడుకరి", email: "test@example.com", picture: "", has_photo: false, since: "", logins: 3, settings: {} } : null });
      }
      if (endpoint === "user_logout" || endpoint === "user_delete") return c.json({ ok: true });
      if (endpoint === "user_pictures") return c.json({ pictures: [] });
      // ఖాతాలో ప్రగతి: నిజమైన సర్వర్ లాగే కలిపి (నక్షత్రాలు ఎక్కువది, చదువు అన్నీ). మొదట ఖాతాలో letters స్థాయి 1 = 3.
      if (endpoint === "user_progress") {
        state.progress ||= { games: { pictures: {}, letters: { 1: 3 }, numbers: {} }, reading: [] };
        if (c.req.method === "POST") {
          const body = await c.req.json().catch(() => ({}));
          state.progressPosts = (state.progressPosts || 0) + 1;
          const inc = body.progress || {};
          for (const g of ["pictures", "letters", "numbers"]) {
            for (const [lv, st] of Object.entries(inc.games?.[g] || {})) {
              state.progress.games[g][lv] = Math.max(Number(state.progress.games[g][lv] || 0), Number(st) || 0);
            }
          }
          const byId = new Map(state.progress.reading.map((r) => [r.id, r]));
          for (const r of inc.reading || []) byId.set(r.id, { ...(byId.get(r.id) || {}), ...r });
          state.progress.reading = [...byId.values()];
        }
        return c.json({ progress: state.progress });
      }
      if (endpoint === "emu_state") return c.json({ progressPosts: state.progressPosts || 0, progress: state.progress || null });
      if (["user_photo", "user_photo_delete", "user_settings", "user_picture", "user_picture_delete"].includes(endpoint)) return c.json({ ok: true });

      // పాఠకుల రచనలు: ఒకటి ఆమోదించినది ఎప్పుడూ ఉంటుంది; పంపినవి "admin చూడాల్సి ఉంది" లో
      const SAMPLE = {
        id: 1, title: "మా ఊరి చెరువు", kind: "vyasam", author: "పరీక్ష రచయిత", date: "2026-12-01", has_pdf: false,
        body: "మా ఊరి చివర ఒక పెద్ద చెరువు ఉంది. వేసవిలో పిల్లలందరూ అక్కడే ఆడుకుంటారు.\n\nసాయంత్రం అయితే కొంగలు గుంపులుగా వస్తాయి. చెరువు గట్టున కూర్చుని చూడటం నాకు చాలా ఇష్టం.",
      };
      if (endpoint === "writings") return c.json({ writings: [{ ...SAMPLE, body: undefined, chars: SAMPLE.body.length }] });
      if (endpoint === "writing") return q.id === "1" ? c.json(SAMPLE) : c.json({ error: "రచన దొరకలేదు." }, 404);
      if (endpoint === "user_writings") return c.json({ writings: state.writings });
      if (endpoint === "user_writing") {
        const body = await c.req.json().catch(() => ({}));
        const id = 100 + state.writings.length;
        state.writings.unshift({ id, title: body.title, kind: body.kind, status: "pending", note: null, created_at: "2026-12-11 10:00:00+00", chars: (body.body || "").length, has_pdf: !!body.pdf });
        return c.json({ ok: true, id });
      }
      if (endpoint === "user_writing_delete") {
        const body = await c.req.json().catch(() => ({}));
        state.writings = state.writings.filter((w) => w.id !== body.id);
        return c.json({ ok: true });
      }

      if (endpoint === "track" || endpoint === "activity") {
        state.tracked += 1;
        return c.json({ ok: true, saved: 1 });
      }

      // మిగతావి (AI, database): నిజమైన API లేనప్పుడు వచ్చే జవాబే — పేజీలు తమ "అందుబాటులో లేదు" సందేశం చూపిస్తాయి
      return c.json({ error: "ఈ సేవ పరీక్షల్లో అందుబాటులో లేదు (emulator)." }, 503);
    };
    app.get("/api/main", handle);
    app.post("/api/main", handle);
  },
});

// నేరుగా నడిపితే: server మొదలుపెట్టి ఆగకుండా ఉంటుంది (Playwright / CI కోసం)
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.RB_API_EMULATOR_PORT || 4100);
  const api = await createEmulator({ service: ratnalabalaApi, port });
  console.log(`[emulate] రత్నాలబాల API: ${api.url}/api/main  (అక్షరాలు: ${loadAksharalu().length})`);
  const stop = async () => {
    await api.close();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

/* ═══════════════════════════════════════════════════════════════
   వెతుకుటకు కావాల్సిన సమాచారం (పద్యాలు, కథలు, సామెతలు, మాలలు) — ఒక్కసారే లోడ్ అవుతుంది,
   ఎందరు వాడినా (ముఖ పేజీ చాట్ బాక్స్, పై పట్టీ వెతుకు బాక్స్…) ఒకే కాపీ పంచుకుంటారు.
   ఇంతకు ముందు RatnaChat.tsx లోనే ఉండేది — ఇప్పుడు పంచుకోవడం కోసం ఇక్కడికి తరలించాం (2026-12).
   ═══════════════════════════════════════════════════════════════ */

import { MALA_GROUPS } from "@/lib/malas";
import { prepare, type Item, type Prepared } from "@/lib/ask/core";

let loading: Promise<Prepared[]> | null = null;

export function loadIndex(): Promise<Prepared[]> {
  loading ??= (async () => {
    const malas: Item[] = MALA_GROUPS.flatMap((g) => g.items.map((m) => ({ k: "g" as const, t: m.label, c: g.label, x: m.intro, u: m.path })));
    // పద్యాలమాల (1), మిరా (2): database లో ఉంటాయి, అదే పేజీలు వాడే endpoint నుంచి
    const fromDb = async (poetId: number, c: string, a: string, u: string): Promise<Item[]> => {
      try {
        const res = await fetch(`/api/getpoems?poet_id=${poetId}`);
        const data: unknown = res.ok ? await res.json() : [];
        const rows = Array.isArray(data)
          ? (data as { title?: unknown; content?: unknown }[]).map((p) => [p.title, p.content] as const)
          : Object.entries((data ?? {}) as Record<string, unknown>).filter(([k]) => k !== "error");
        return rows
          .filter((r): r is readonly [string, string] => typeof r[0] === "string" && typeof r[1] === "string")
          .map(([t, x]) => ({ k: "p" as const, t, c, a, x: x.trim(), u }));
      } catch (error) {
        console.error(`[అడగండి] poet_id=${poetId} పద్యాలు రాలేదు:`, error);
        return [];
      }
    };
    try {
      const [res, own, mira] = await Promise.all([
        fetch("/ask-index.json"),
        fromDb(1, "పద్యాలమాల", "శ్రీ మిరియాల వెంకటరత్నం గారు", "/poems"),
        fromDb(2, "మిరా పద్యాలు", "డాక్టర్ శ్రీ మిరియాల రామకృష్ణ గారు", "/mirapoems"),
      ]);
      const data = res.ok ? ((await res.json()) as { items?: Item[] }) : {};
      // database పద్యాలమాల వస్తే, అదే పద్యాల పాత కాపీ (content/chatbot) వదిలేయండి: రెండుసార్లు చూపకూడదు
      const fixed = (data.items ?? []).filter((i) => !(own.length && i.c === "భావరత్నబాల"));
      return prepare([...malas, ...own, ...mira, ...fixed]);
    } catch (error) {
      console.error("[అడగండి] /ask-index.json చదవలేకపోయాం:", error);
      loading = null; // మళ్ళీ ప్రయత్నించవచ్చు
      return prepare(malas);
    }
  })();
  return loading;
}

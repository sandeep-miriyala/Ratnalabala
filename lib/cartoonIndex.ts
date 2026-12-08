/* బొమ్మలతో తెలుగు: CarttonByLetter/index.json ఒక్కసారే తెస్తాం (ముంగిలి పట్టీ, ఆట రెండూ ఇదే వాడతాయి) */

export const CARTOON_FOLDER = "/CarttonByLetter/";
const EXCLUDED = new Set(["ratnalabala-icons.png", "store_icon.png"]);
const IMAGE = /\.(png|jpe?g|webp|gif|avif)$/i;

let list: Promise<string[]> | null = null;

/** బొమ్మల file పేర్లు (తెలుగు అక్షర క్రమంలో). విఫలమైతే error విసురుతుంది, మళ్ళీ ప్రయత్నించవచ్చు. */
export function loadCartoonFiles(): Promise<string[]> {
  list ??= fetch(`${CARTOON_FOLDER}index.json`)
    .then((r) => {
      if (!r.ok) throw new Error("Manifest request failed");
      return r.json() as Promise<unknown>;
    })
    .then((data) => {
      if (!Array.isArray(data)) throw new Error("Invalid image manifest");
      return data
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim())
        .filter((f) => IMAGE.test(f) && !EXCLUDED.has(f.toLowerCase()) && !f.includes("/") && !f.includes("\\"))
        .sort((a, b) => a.localeCompare(b, "te"));
    })
    .catch((e: unknown) => {
      list = null;
      throw e;
    });
  return list;
}

/** పదం = file పేరు (extension లేకుండా) */
export const cartoonWord = (file: string) => file.replace(/\.[^/.]+$/, "").trim();
/** చిన్న బొమ్మ (200px webp) — ముంగిలి పట్టీ కోసం */
export const cartoonThumb = (file: string) => `${CARTOON_FOLDER}thumbs/${encodeURIComponent(cartoonWord(file))}.webp`;

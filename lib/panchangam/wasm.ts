// Rust → WebAssembly పంచాంగ engine loader (rust/panchang).
// WASM దొరికితే అదే వాడుతుంది; దొరకకపోతే (పాత browser, offline లో మొదటిసారి)
// PanchangaCard లోని TypeScript లెక్కలే నడుస్తాయి. రెండూ ఒకే సూత్రాలు, ఒకే ఫలితాలు.

export type PanchangWasm = {
  memory: WebAssembly.Memory;
  engine_version(): number;
  julian_day(ms: number): number;
  sun_lon(jd: number): number;
  moon_lon(jd: number): number;
  ayanamsa(jd: number): number;
  tithi_no(jd: number): number;
  nak_no(jd: number): number;
  yoga_no(jd: number): number;
  rashi_at(jd: number): number;
  karana_of(diff: number): number;
  find_change(startJd: number, kind: number): number;
  sun_rise_set(noonJd: number, lat: number, lon: number, tz: number, which: number): number;
  panchang_at(jd: number): number;
  new_moons(startJd: number, endJd: number): number;
  new_moons_ptr(): number;
};

const WASM_URL = "/wasm/vs_panchang.wasm";
const EXPECTED_VERSION = 1;

let wasm: PanchangWasm | null = null;
let loading: Promise<PanchangWasm | null> | null = null;

/** WASM సిద్ధమైతే దాన్ని, లేకపోతే null (sync). */
export function getPanchangWasm(): PanchangWasm | null {
  return wasm;
}

/** ఒక్కసారే load చేస్తుంది; విఫలమైతే null, TS లెక్కలు కొనసాగుతాయి. */
export function loadPanchangWasm(): Promise<PanchangWasm | null> {
  if (wasm) return Promise.resolve(wasm);
  if (loading) return loading;
  if (typeof window === "undefined" || typeof WebAssembly === "undefined") {
    return Promise.resolve(null);
  }
  loading = (async () => {
    try {
      const res = await fetch(WASM_URL);
      if (!res.ok) return null;
      const { instance } = await WebAssembly.instantiate(await res.arrayBuffer());
      const ex = instance.exports as unknown as PanchangWasm;
      if (ex.engine_version() !== EXPECTED_VERSION) return null;
      wasm = ex;
      return wasm;
    } catch {
      return null;
    }
  })();
  return loading;
}

/** WASM లో అమావాస్యల జాబితా (JD). */
export function wasmNewMoons(w: PanchangWasm, startJd: number, endJd: number): number[] {
  const n = w.new_moons(startJd, endJd);
  const p = w.new_moons_ptr() / 8;
  return Array.from(new Float64Array(w.memory.buffer).slice(p, p + n));
}

import { calcForDate, sunSiderealNoon, type DayPanchang } from "./engine";
// తెలుగు పండుగలు — వాజసనేయీ సంధ్యావందనం (src/data/festivals.ts) నుంచి.
// మాసం + పక్షం + సూర్యోదయ తిథి కలిస్తే ఆ రోజు పండుగ.

export interface Festival {
  key: string;
  name: string;
  masa?: string;
  paksha?: "శుక్ల" | "కృష్ణ";
  tithi: string;
  description: string;
}

export const FESTIVALS: Festival[] = [
  // ── 1. చైత్ర మాసం ──
  { key: "ugadi", name: "ఉగాది", masa: "చైత్ర", paksha: "శుక్ల", tithi: "పాడ్యమి", description: "తెలుగు నూతన సంవత్సరం" },
  { key: "kamada_ekadashi", name: "కామదా ఏకాదశి", masa: "చైత్ర", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "కోరికలు నెరవేర్చే ఏకాదశి" },
  { key: "ramanavami", name: "శ్రీరామనవమి", masa: "చైత్ర", paksha: "శుక్ల", tithi: "నవమి", description: "శ్రీరాముని కల్యాణం మరియు జన్మదినం" },
  { key: "varuthini_ekadashi", name: "వరూధిని ఏకాదశి", masa: "చైత్ర", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "సౌభాగ్య ప్రాప్తి ఏకాదశి" },
  { key: "hanumanjayanti", name: "హనుమజ్జయంతి", masa: "చైత్ర", tithi: "పూర్ణిమ", description: "హనుమంతుని జన్మదినోత్సవం" },

  // ── 2. వైశాఖ మాసం ──
  { key: "akshayatrithiya", name: "అక్షయ తృతీయ", masa: "వైశాఖ", paksha: "శుక్ల", tithi: "తదియ", description: "లక్ష్మీదేవి పూజ, బంగారు/ధాన్య కొనుగోలుకు శ్రేష్టం" },
  { key: "mohini_ekadashi", name: "మోహిని ఏకాదశి", masa: "వైశాఖ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "మోహాలు తొలగించే ఏకాదశి" },
  { key: "narasimhajayanti", name: "శ్రీ నరసింహ జయంతి", masa: "వైశాఖ", paksha: "శుక్ల", tithi: "చతుర్దశి", description: "నరసింహ స్వామి ఆవిర్భావ దినం" },
  { key: "vaishakhabuddhapournami", name: "వైశాఖ పౌర్ణమి / బుద్ధ పౌర్ణమి", masa: "వైశాఖ", tithi: "పూర్ణిమ", description: "కూర్మ జయంతి మరియు బుద్ధ జయంతి" },
  { key: "apara_ekadashi", name: "అపరా ఏకాదశి", masa: "వైశాఖ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "అపరిమిత పుణ్య ఫలాన్నిచ్చే ఏకాదశి" },

  // ── 3. జ్యేష్ఠ మాసం ──
  { key: "nirjala_ekadashi", name: "నిర్జల ఏకాదశి", masa: "జ్యేష్ఠ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "మంచి నీళ్ళు కూడా తాగకుండా ఆచరించే మహా ఏకాదశి" },
  { key: "vatasavitri", name: "వట సావిత్రీ వ్రతం", masa: "జ్యేష్ఠ", tithi: "పూర్ణిమ", description: "దీర్ఘ సుమంగళీ ప్రాప్తి వ్రతం" },
  { key: "yogini_ekadashi", name: "యోగినీ ఏకాదశి", masa: "జ్యేష్ఠ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "సకల రోగ నివారణ ఏకాదశి" },

  // ── 4. ఆషాఢ మాసం ──
  { key: "tolyekadashi", name: "తొలి ఏకాదశి (శయని ఏకాదశి)", masa: "ఆషాఢ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "చాతుర్మాస్య వ్రత ప్రారంభం, విష్ణు శయన ఏకాదశి" },
  { key: "ashadhapournami", name: "గురు పౌర్ణమి (వ్యాస పౌర్ణమి)", masa: "ఆషాఢ", tithi: "పూర్ణిమ", description: "వేద వ్యాస జయంతి, గురు పూజల సమయం" },
  { key: "kamika_ekadashi", name: "కామికా ఏకాదశి", masa: "ఆషాఢ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "పితృదోష నివారణ ఏకాదశి" },

  // ── 5. శ్రావణ మాసం ──
  { key: "naganchathurthi", name: "నాగుల చవితి (శ్రావణ)", masa: "శ్రావణ", paksha: "శుక్ల", tithi: "చవితి", description: "నాగ దేవతల పూజ" },
  { key: "shravana_putrada_ekadashi", name: "పుత్రదా ఏకాదశి (శ్రావణ)", masa: "శ్రావణ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "సంతాన ప్రాప్తి నిచ్చే ఏకాదశి" },
  { key: "rakhi", name: "రాఖీ పౌర్ణమి / జంధ్యాల పౌర్ణమి", masa: "శ్రావణ", tithi: "పూర్ణిమ", description: "రక్షాబంధన్, నూతన యజ్ఞోపవీత ధారణ" },
  { key: "gokulashtami", name: "శ్రీ కృష్ణాష్టమి", masa: "శ్రావణ", paksha: "కృష్ణ", tithi: "అష్టమి", description: "శ్రీకృష్ణ భగవానుని జయంతి" },
  { key: "aja_ekadashi", name: "అజా ఏకాదశి", masa: "శ్రావణ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "పాప నివారణ ఏకాదశి" },

  // ── 6. భాద్రపద మాసం ──
  { key: "vinayakachavithi", name: "వినాయక చవితి", masa: "భాద్రపద", paksha: "శుక్ల", tithi: "చవితి", description: "వరసిద్ధి వినాయక వ్రతం" },
  { key: "parivartini_ekadashi", name: "పరివర్తిని ఏకాదశి (వామన ఏకాదశి)", masa: "భాద్రపద", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "విష్ణుమూర్తి మరొక వైపునకు తిరిగే ఏకాదశి" },
  { key: "anantapadmanabha", name: "అనంత పద్మనాభ వ్రతం", masa: "భాద్రపద", paksha: "శుక్ల", tithi: "చతుర్దశి", description: "14 ముడుల తోరం పూజ" },
  { key: "indira_ekadashi", name: "ఇందిరా ఏకాదశి", masa: "భాద్రపద", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "పితృదేవతలకు ముక్తినిచ్చే ఏకాదశి" },
  { key: "mahalayam", name: "మహాలయ అమవాస్య", masa: "భాద్రపద", tithi: "అమావాస్య", description: "పితృపక్ష సమప్తి & తర్పణాలు" },

  // ── 7. ఆశ్వయుజ మాసం ──
  { key: "navaratristart", name: "శరన్నవరాత్రుల ప్రారంభం / బతుకమ్మ", masa: "ఆశ్వయుజ", paksha: "శుక్ల", tithi: "పాడ్యమి", description: "దేవీ నవరాత్రుల ఆరంభం" },
  { key: "durgashtami", name: "దుర్గాష్టమి", masa: "ఆశ్వయుజ", paksha: "శుక్ల", tithi: "అష్టమి", description: "నవరాత్రుల్లో దుర్గాదేవి ఆరాధన" },
  { key: "pasankusa_ekadashi", name: "పాపాంకుశా ఏకాదశి", masa: "ఆశ్వయుజ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "పాపాలను అంకుశంలా నశింపజేసే ఏకాదశి" },
  { key: "vijayadashami", name: "విజయదశమి / దసరా", masa: "ఆశ్వయుజ", paksha: "శుక్ల", tithi: "దశమి", description: "శమీ (జమ్మి) పూజ" },
  { key: "rama_ekadashi", name: "రమా ఏకాదశి", masa: "ఆశ్వయుజ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "లక్ష్మీదేవి అనుగ్రహం పొందే ఏకాదశి" },
  { key: "narakachaturdashi", name: "నరక చతుర్దశి", masa: "ఆశ్వయుజ", paksha: "కృష్ణ", tithi: "చతుర్దశి", description: "అభ్యంజన స్నానం" },
  { key: "deepavali", name: "దీపావళి / కేదారేశ్వర వ్రతం", masa: "ఆశ్వయుజ", tithi: "అమావాస్య", description: "లక్ష్మీ పూజ, దీపాల సంబరం" },

  // ── 8. కార్తీక మాసం ──
  { key: "nagulachavithi_karthika", name: "నాగుల చవితి (కార్తీక)", masa: "కార్తీక", paksha: "శుక్ల", tithi: "చవితి", description: "పుట్టలో పాలు పోసే రోజు" },
  { key: "probodhini_ekadashi", name: "ఉత్థాన ఏకాదశి (దేవోత్థాన ఏకాదశి)", masa: "కార్తీక", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "విష్ణుమూర్తి నిద్ర నుండి మేల్కొనే ఏకాదశి" },
  { key: "ksheerabdi", name: "క్షీరాబ్ది ద్వాదశి", masa: "కార్తీక", paksha: "శుక్ల", tithi: "ద్వాదశి", description: "తులసీ-ఉసిరి కళ్యాణం" },
  { key: "karthikapournami", name: "కార్తీక పౌర్ణమి", masa: "కార్తీక", tithi: "పూర్ణిమ", description: "365 వత్తుల దీపారాధన" },
  { key: "utpanna_ekadashi", name: "ఉత్పత్తి ఏకాదశి", masa: "కార్తీక", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "ఏకాదశి దేవి ఆవిర్భవించిన రోజు" },

  // ── 9. మార్గశిర మాసం ──
  { key: "subrahmanyashasthi", name: "సుబ్రహ్మణ్య షష్ఠి", masa: "మార్గశిర", paksha: "శుక్ల", tithi: "షష్ఠి", description: "సుబ్రహ్మణ్య స్వామి ఆరాధన" },
  { key: "mokshada_ekadashi", name: "మోక్షద ఏకాదశి / గీతా జయంతి", masa: "మార్గశిర", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "భగవద్గీత ఆవిర్భావ దినం & మోక్షాన్నిచ్చే ఏకాదశి" },
  { key: "saphala_ekadashi", name: "సఫలా ఏకాదశి", masa: "మార్గశిర", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "కార్య సఫలతనిచ్చే ఏకాదశి" },

  // ── 10. పుష్య (పుష్యమి) మాసం ──
  { key: "vaikuntaekadashi", name: "వైకుంఠ ఏకాదశి (ముక్కోటి ఏకాదశి)", masa: "పుష్య", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "ఉత్తర ద్వార దర్శనం, పుత్రదా ఏకాదశి" },
  { key: "shattila_ekadashi", name: "షట్ తిలా ఏకాదశి", masa: "పుష్య", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "నువ్వులతో 6 రకాల దానాలు చేసే ఏకాదశి" },

  // ── 11. మాఘ మాసం ──
  { key: "vasantapanchami", name: "వసంత పంచమి", masa: "మాఘ", paksha: "శుక్ల", tithi: "పంచమి", description: "సరస్వతీ జయంతి" },
  { key: "jaya_ekadashi", name: "జయా ఏకాదశి", masa: "మాఘ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "పాప నివారణ, విజయ ప్రాప్తి ఏకాదశి" },
  { key: "bhishmaekadashi", name: "భీష్మ ఏకాదశి", masa: "మాఘ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "విష్ణు సహస్రనామ ఆవిర్భావ దినం" },
  { key: "rathasaptami", name: "రథ సప్తమి", masa: "మాఘ", paksha: "శుక్ల", tithi: "సప్తమి", description: "సూర్య జయంతి" },
  { key: "vijaya_ekadashi", name: "విజయా ఏకాదశి", masa: "మాఘ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "శత్రు జయం, విజయ ఫలం" },
  { key: "mahashivaratri", name: "మహా శివరాత్రి", masa: "మాఘ", paksha: "కృష్ణ", tithi: "చతుర్దశి", description: "లింగోద్భవ కాల శివారాధన" },

  // ── 12. ఫాల్గుణ మాసం ──
  { key: "amalaki_ekadashi", name: "ఆమలకీ ఏకాదశి", masa: "ఫాల్గుణ", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "ఉసిరి చెట్టు పూజ & ఆరోగ్య ప్రాప్తి" },
  { key: "holi", name: "హోలీ (వసంతోత్సవం)", masa: "ఫాల్గుణ", tithi: "పూర్ణిమ", description: "రంగుల పండుగ" },
  { key: "papamochani_ekadashi", name: "పాపమోచనీ ఏకాదశి", masa: "ఫాల్గుణ", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "సకల పాపాల విముక్తి ఏకాదశి" },

  // ── 13. అధిక మాస ఏకాదశులు (అధిక మాసం వచ్చినప్పుడు మాత్రమే) ──
  { key: "padmini_ekadashi", name: "పద్మిని ఏకాదశి", masa: "అధిక", paksha: "శుక్ల", tithi: "ఏకాదశి", description: "అధిక మాస శుక్ల పక్ష ఏకాదశి" },
  { key: "parama_ekadashi", name: "పరమ ఏకాదశి", masa: "అధిక", paksha: "కృష్ణ", tithi: "ఏకాదశి", description: "అధిక మాస కృష్ణ పక్ష ఏకాదశి (దారిద్ర నివారణ)" },
];



export type Mark = { name: string; kind: "festival" | "ekadashi" | "purnima" | "amavasya" | "shivaratri" | "sankranti"; note?: string };
export type CalDay = { date: Date; p: DayPanchang; marks: Mark[] };

const SANKRAMANA = ["మేష", "వృషభ", "మిథున", "కర్కాటక", "సింహ", "కన్యా", "తులా", "వృశ్చిక", "ధనుర్", "మకర", "కుంభ", "మీన"];
const norm = (s: string) => s.replace("పూర్ణిమ", "పౌర్ణమి");

function festivalsOn(p: DayPanchang): Festival[] {
  const adhika = p.masa.startsWith("అధిక");
  return FESTIVALS.filter((f) => {
    if (norm(f.tithi) !== p.tithi) return false;
    if (f.paksha && !p.paksha.startsWith(f.paksha)) return false;
    if (f.masa === "అధిక") return adhika;
    return !adhika && !!f.masa && p.masa.replace("నిజ ", "") === f.masa;
  });
}

function marksOf(p: DayPanchang, prev: DayPanchang | null, date: Date): Mark[] {
  const out: Mark[] = [];
  // వృద్ధి తిథి (రెండు సూర్యోదయాలు ఒకే తిథి): పండుగ మొదటి రోజే
  const sameAsPrev = !!prev && prev.tithi === p.tithi && prev.paksha === p.paksha;
  if (!sameAsPrev) {
    for (const f of festivalsOn(p)) out.push({ name: f.name, kind: f.tithi === "ఏకాదశి" ? "ekadashi" : "festival", note: f.description });
    if (p.tithi === "ఏకాదశి" && !out.some((m) => m.kind === "ekadashi")) out.push({ name: `${p.pakshaFull} ఏకాదశి`, kind: "ekadashi" });
    if (p.tithi === "పౌర్ణమి" && !out.length) out.push({ name: "పౌర్ణమి", kind: "purnima" });
    if (p.tithi === "అమావాస్య" && !out.length) out.push({ name: "అమావాస్య", kind: "amavasya" });
    if (p.tithi === "చతుర్దశి" && p.pakshaFull === "కృష్ణ" && !out.length) out.push({ name: "మాస శివరాత్రి", kind: "shivaratri" });
  }
  // సంక్రమణం: ఈ రోజు మధ్యాహ్నానికి సూర్యుడు కొత్త రాశిలోకి వచ్చాడా
  const y = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  const r0 = Math.floor(sunSiderealNoon(y) / 30), r1 = Math.floor(sunSiderealNoon(date) / 30);
  if (r0 !== r1) out.push(r1 === 9 ? { name: "మకర సంక్రాంతి", kind: "sankranti" } : { name: `${SANKRAMANA[r1]} సంక్రమణం`, kind: "sankranti" });
  return out;
}

const _months = new Map<string, CalDay[]>();
/** ఒక నెల రోజులన్నీ: పంచాంగం + పండుగలు */
export function monthDays(year: number, month: number, lat?: number, lng?: number): CalDay[] {
  const key = `${year}-${month}-${lat ?? ""}-${lng ?? ""}`;
  const hit = _months.get(key);
  if (hit) return hit;
  const n = new Date(year, month + 1, 0).getDate();
  let prev: DayPanchang | null = calcForDate(new Date(year, month, 0), lat, lng);
  const out: CalDay[] = [];
  for (let d = 1; d <= n; d++) {
    const date = new Date(year, month, d);
    const p = calcForDate(date, lat, lng);
    out.push({ date, p, marks: marksOf(p, prev, date) });
    prev = p;
  }
  if (_months.size > 40) _months.clear();
  _months.set(key, out);
  return out;
}

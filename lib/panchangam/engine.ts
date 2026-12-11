// ─────────────────────────────────────────────────────────────────────────────
// పంచాంగం engine — వాజసనేయీ సంధ్యావందనం (PanchangaCard.tsx, calcForDate) నుంచి తీసుకున్నది (V = R: అదే code).
// Rust → WASM (public/wasm/vs_panchang.wasm, lib/panchangam/wasm.ts) సిద్ధమైతే అదే, లేకపోతే ఇదే TypeScript — ఒకే ఫలితాలు.
// సూర్య, చంద్ర స్థానాలు (Meeus, చంద్రుడికి 50 పదాలు), లాహిరీ అయనాంశ, సూర్యోదయ తిథి,
// నక్షత్రం, యోగం, కరణం, అమాంత మాసం (అధిక / నిజ), సంవత్సరం, రాహుకాలం, వర్జ్యం …
// లెక్కలన్నీ ఈ పరికరంలోనే — ఏ server కీ ఏమీ వెళ్ళదు.
// ─────────────────────────────────────────────────────────────────────────────
/* eslint-disable */
import { getPanchangWasm, wasmNewMoons } from "./wasm";
import { defaultPlace } from "./places";
export const VARA_SHORT   = ["ఆది","సోమ","మంగళ","బుధ","గురు","శుక్ర","శని"];
export const VARA_FULL    = ["ఆదివారం","సోమవారం","మంగళవారం","బుధవారం","గురువారం","శుక్రవారం","శనివారం"];
const VARA_TE_LONG = ["భాను వాసరే","సోమ వాసరే","మంగళ వాసరే","బుధ వాసరే","గురు వాసరే","శుక్ర వాసరే","శని వాసరే"];
const VARA_CLR     = ["#f59e0b","#3b82f6","#ef4444","#10b981","#8b5cf6","#ec4899","#6b7280"];
export const TITHI_TE     = [
  "పాడ్యమి","విదియ","తదియ","చవితి","పంచమి","షష్ఠి","సప్తమి","అష్టమి","నవమి","దశమి",
  "ఏకాదశి","ద్వాదశి","త్రయోదశి","చతుర్దశి","పౌర్ణమి",
  "పాడ్యమి","విదియ","తదియ","చవితి","పంచమి","షష్ఠి","సప్తమి","అష్టమి","నవమి","దశమి",
  "ఏకాదశి","ద్వాదశి","త్రయోదశి","చతుర్దశి","అమావాస్య",
];
export const NAK_TE = [
  "అశ్వని","భరణి","కృత్తిక","రోహిణి","మృగశిర","ఆర్ద్ర","పునర్వసు","పుష్యమి","ఆశ్లేష","మఖ",
  "పూర్వ ఫల్గుణి","ఉత్తర ఫల్గుణి","హస్త","చిత్త","స్వాతి","విశాఖ","అనూరాధ","జ్యేష్ఠ",
  "మూల","పూర్వాషాఢ","ఉత్తరాషాఢ","శ్రవణ","ధనిష్ఠ","శతభిష","పూర్వాభాద్ర","ఉత్తరాభాద్ర","రేవతి",
];
const YOGA_TE = [
  "విష్కంభ","ప్రీతి","ఆయుష్మాన్","సౌభాగ్య","శోభన","అతిగండ","సుకర్మ","ధృతి","శూల","గండ",
  "వృద్ధి","ధ్రువ","వ్యాఘాత","హర్షణ","వజ్ర","సిద్ధి","వ్యతీపాత","వరీయాన్","పరిఘ","శివ",
  "సిద్ధ","సాధ్య","శుభ","శుక్ల","బ్రహ్మ","ఇంద్ర","వైధృతి",
];
const KARANA_TE = ["బవ","బాలవ","కౌలవ","తైతిల","గర","వణిజ","విష్టి","శకుని","చతుష్పాద","నాగ","కింస్తుఘ్న"];
export const MASA_TE   = ["చైత్ర","వైశాఖ","జ్యేష్ఠ","ఆషాఢ","శ్రావణ","భాద్రపద","ఆశ్వయుజ","కార్తీక","మార్గశిర","పుష్య","మాఘ","ఫాల్గుణ"];
export const RASHI_TE  = ["మేషం","వృషభం","మిధునం","కర్కాటకం","సింహం","కన్య","తుల","వృశ్చికం","ధనుస్సు","మకరం","కుంభం","మీనం"];
const RITU_TE   = ["వసంత","వసంత","గ్రీష్మ","గ్రీష్మ","వర్ష","వర్ష","శరద్","శరద్","హేమంత","హేమంత","శిశిర","శిశిర"];
export const MONTH_TE  = ["జనవరి","ఫిబ్రవరి","మార్చి","ఏప్రిల్","మే","జూన్","జులై","ఆగస్టు","సెప్టెంబర్","అక్టోబర్","నవంబర్","డిసెంబర్"];
const SAMVATSARA = ["ప్రభవ","విభవ","శుక్ల","ప్రమోదూత","ప్రజోత్పత్తి","అంగీరస","శ్రీముఖ","భావ","యువ","ధాత","ఈశ్వర","బహుధాన్య","ప్రమాది","విక్రమ","వృష","చిత్రభాను","స్వభాను","తారణ","పార్థివ","వ్యయ","సర్వజిత్","సర్వధారి","విరోధి","వికృతి","ఖర","నందన","విజయ","జయ","మన్మధ","దుర్ముఖి","హేవిళంబి","విళంబి","వికారి","శార్వరి","ప్లవ","శుభకృత్","శోభకృత్","క్రోధి","విశ్వావసు","పరాభవ","ప్లవంగ","కీలక","సౌమ్య","సాధారణ","విరోధకృత్","పరీధావి","ప్రమాదీచ","ఆనంద","రాక్షస","నల","పింగళ","కాళయుక్తి","సిద్ధార్థి","రౌద్రి","దుర్మతి","దుందుభి","రుధిరోద్గారి","రక్తాక్షి","క్రోధన","అక్షయ"];
const RAHU_SLOT   = [8,2,7,5,6,4,3];
const YAMA_SLOT   = [5,4,3,2,1,7,6];
const GULIKA_SLOT = [7,6,5,4,3,2,1];
// Varjyam offsets (hours after sunrise) — verified vs ఆంజనేయశాస్త్రి.కొంపెల్ల reference Jun 24 2026
// చిత్త(13)=17.13 → sr+17.13=22:38 ✅  అమృత చిత్త=4.45 → sr+4.45=9:57 ✅
// వర్జ్యం / అమృతకాలం: నక్షత్రం మొదలైన తర్వాత ఎన్ని ఘటికలకు (60 ఘటికలు = ఆ నక్షత్రం మొత్తం నిడివి).
// నిడివి 4 ఘటికలు. అశ్విని నుంచి రేవతి వరకు. (పాత version సూర్యోదయం నుంచి స్థిర గంటలు కలిపేది — తప్పు.)
const VARJYA_GHATI = [50,24,30,40,14,11,30,20,32,30,20,18,21,20,14,14,10,14,20,24,20,10,10,18,16,24,30];
const AMRITA_GHATI = [42,48,54,52,38,35,54,44,56,54,44,42,45,44,38,38,34,38,44,48,44,34,34,42,40,48,54];

type DurmuhuRule = { day: number[]; night?: number };
// దుర్ముహూర్తం: పగలు 15 ముహూర్తాలు (సూర్యోదయం–సూర్యాస్తమయం / 15). వారానికి ఏ ముహూర్తం(లు) (0 నుంచి లెక్క).
// పాత పట్టిక "గంట.నిమిషం" (8.48 = 8గం 48ని) ని దశాంశ గంటలుగా (8.48గం) వాడింది, రోజు నిడివినీ పట్టించుకోలేదు.
const DURMUHU_TABLE: DurmuhuRule[] = [
  { day: [13] },          // ఆదివారం: 14వ
  { day: [8, 11] },       // సోమవారం: 9, 12
  { day: [3], night: 6 }, // మంగళవారం: 4వ + రాత్రి 7వ
  { day: [7] },           // బుధవారం: 8వ
  { day: [5, 11] },       // గురువారం: 6, 12
  { day: [3, 8] },        // శుక్రవారం: 4, 9
  { day: [0, 1] },        // శనివారం: 1, 2
];
function durmuhurtamRanges(sr: number, ss: number, vIdx: number): [number, number][] {
  const rule = DURMUHU_TABLE[vIdx];
  const dm = (ss - sr) / 15;
  const nm = (24 - (ss - sr)) / 15;
  const ranges: [number, number][] = [];
  // వరుస ముహూర్తాలు (శనివారం 1, 2) ఒకే సమయంగా
  for (const i of rule.day) {
    const last = ranges[ranges.length - 1];
    const st = sr + i * dm;
    if (last && Math.abs(last[1] - st) < 1e-6) last[1] = st + dm;
    else ranges.push([st, st + dm]);
  }
  if (rule.night != null) ranges.push([ss + rule.night * nm, ss + (rule.night + 1) * nm]);
  return ranges;
}

// ══════════════════════════════════════════════
// ASTRONOMY
// ══════════════════════════════════════════════
const toRad  = (d: number) => d * Math.PI / 180;
const mod360 = (x: number) => ((x % 360) + 360) % 360;

// FIX: Julian Day of the real instant (UTC). The old formula read the local clock as UT
// (5½ hours off in India) and skipped the January/February correction (≈1¾ days off).
function julianDay(dt: Date): number {
  return dt.getTime()/86400000+2440587.5;
}
// The tithi running at any moment (for jayantis: midday). calcForDate gives
// the tithi at sunrise only.
export function tithiAtTime(dt: Date) {
  const t = tithiNo(julianDay(dt));
  return { tIdx: t, tithi: TITHI_TE[t], paksha: t < 15 ? "శుక్ల పక్షం" : "కృష్ణ పక్షం" };
}
const jdToDate=(jd:number)=>new Date((jd-2440587.5)*86400000);
function sunLon(jd: number): number {
  const w=getPanchangWasm(); if(w)return w.sun_lon(jd);
  const T=(jd-2451545)/36525;
  const L0=mod360(280.46646+36000.76983*T);
  const M=mod360(357.52911+35999.05029*T), Mr=toRad(M);
  return mod360(L0+(1.914602-0.004817*T)*Math.sin(Mr)+0.019993*Math.sin(2*Mr)+0.000289*Math.sin(3*Mr));
}
function moonLon(jd: number): number {
  const w=getPanchangWasm(); if(w)return w.moon_lon(jd);
  const T=(jd-2451545)/36525,T2=T*T,T3=T2*T,T4=T3*T;
  const Lp=mod360(218.3164477+481267.88123421*T-0.0015786*T2+T3/538841-T4/65194000);
  const D=mod360(297.8501921+445267.1114034*T-0.0018819*T2+T3/545868-T4/113065000);
  const M=mod360(357.5291092+35999.0502909*T-0.0001536*T2+T3/24490000);
  const Mp=mod360(134.9633964+477198.8675055*T+0.0087414*T2+T3/69699-T4/14712000);
  const F=mod360(93.2720950+483202.0175233*T-0.0036539*T2-T3/3526000+T4/863310000);
  const A1=mod360(119.75+131.849*T),A2=mod360(53.09+479264.290*T);
  const E=1-0.002516*T-0.0000074*T2,E2=E*E,r=toRad;
  const terms:number[][]=[
    [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
    [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
    [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
    [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
    [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
    [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
    [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
    [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
    [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
    [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
    [2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
    [2,1,-2,0,691],[2,-1,0,-2,-596],[4,0,1,0,549],[0,0,4,0,537],
    [4,-1,0,0,520],[1,0,-2,0,-487],
  ];
  let SL=0;
  for(const[dD,dM,dMp,dF,c] of terms){
    let cc=c;
    if(Math.abs(dM)===1)cc*=E; else if(Math.abs(dM)===2)cc*=E2;
    SL+=cc*Math.sin(r(dD*D+dM*M+dMp*Mp+dF*F));
  }
  SL+=3958*Math.sin(r(A1))+1962*Math.sin(r(Lp-F))+318*Math.sin(r(A2));
  return mod360(Lp+SL/1000000);
}
// FIX: Lahiri ayanamsa grows ≈1.397° per century (50.3″ a year). The old rate (0.0136°/century)
// left it ≈0.37° short in 2026: nakshatra ≈40 min and yoga ≈80 min too early.
function ayanamsa(jd: number): number {
  const T=(jd-2451545)/36525;
  return 23.85306+1.39722*T+0.00018*T*T;
}

// FIX: ఉగాది = చైత్ర శుక్ల పాడ్యమి. అమావాస్య ఎప్పుడు ముగిసిందో కచ్చితంగా వెతికి, సూర్యోదయ నియమం పాటిస్తాం:
// పాడ్యమి సూర్యోదయానికి ముందే మొదలైతే ఆ రోజే; తర్వాత మొదలై మరుసటి సూర్యోదయం వరకు ఉంటే మరుసటి రోజు;
// రెండు సూర్యోదయాల మధ్యే మొదలై ముగిస్తే (క్షయ పాడ్యమి) మొదలైన రోజే. (2026: మార్చి 19 ✅)
const _ugadiCache: Record<number,Date>={};
function findUgadi(year: number): Date {
  if(_ugadiCache[year])return _ugadiCache[year];
  let jd=julianDay(new Date(Date.UTC(year,1,1)));
  for(let i=0;i<90;i++,jd+=1){
    const e0=sid(jd),e1=sid(jd+1);
    if(mod360(e0.m-e0.s)>300&&mod360(e1.m-e1.s)<60){ // ఈ 24 గంటల్లో అమావాస్య ముగుస్తుంది
      const nm=findChange(jd,(x)=>tithiNo(x)>=15?1:0);
      const sunSid=mod360(sunLon(nm)-ayanamsa(nm));
      if(sunSid<330)continue; // చైత్రం: అమావాస్య సమయంలో సూర్యుడు మీనంలో
      const pEnd=findChange(nm+0.01,tithiNo);
      const start=jdToDate(nm),d=new Date(start.getFullYear(),start.getMonth(),start.getDate());
      const next=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
      const srAt=(x:Date)=>x.getTime()+getSunriseSunset(x).sr*3600000;
      const day=start.getTime()<=srAt(d)?d:(jdToDate(pEnd).getTime()>srAt(next)?next:d);
      _ugadiCache[year]=day;return day;
    }
  }
  _ugadiCache[year]=new Date(year,2,25);return _ugadiCache[year];
}
function getSamvatsara(dt: Date): string {
  const ugadi=findUgadi(dt.getFullYear());
  const shaka=dt>=ugadi?dt.getFullYear()-78:dt.getFullYear()-79;
  return SAMVATSARA[((shaka-1909)%60+60)%60];
}
function getTeluguMasaIdx(dt: Date): number {
  const noon=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0);
  const jd=julianDay(noon),ay=ayanamsa(jd);
  return Math.floor(mod360(sunLon(jd)-ay)/30)%12;
}

// ══════════════════════════════════════════════
// NEW MOONS — ఏ సంవత్సరానికైనా. ముందు Nov 2025 → Mar 2031 మాత్రమే లెక్కించేవాళ్ళం;
// ఆ బయట మాసం (అధిక / నిజ) తప్పుగా వచ్చేది. ఇప్పుడు అడిగిన తేదీ చుట్టూ ఉన్న అమావాస్యలు
// (≈ 70 రోజులు ముందు నుంచి 40 రోజులు తర్వాత వరకు) లెక్కించి, 29 రోజుల గుంపులుగా గుర్తుంచుకుంటాం.
// ══════════════════════════════════════════════
const _nmWindows=new Map<number,number[]>();
function scanNewMoons(startJD:number,endJD:number):number[]{
  const w=getPanchangWasm();
  if(w)return wasmNewMoons(w,startJD,endJD);
  const list:number[]=[];
  let prev=mod360(moonLon(startJD)-sunLon(startJD));
  for(let jd=startJD+1;jd<endJD;jd+=1){
    const diff=mod360(moonLon(jd)-sunLon(jd));
    if(prev>300&&diff<60){
      let lo=jd-1,hi=jd;
      for(let i=0;i<50;i++){
        const mid=(lo+hi)/2;
        if(mod360(moonLon(mid)-sunLon(mid))>180)lo=mid;else hi=mid;
      }
      list.push((lo+hi)/2);
    }
    prev=diff;
  }
  return list;
}
/** jd కి ముందు కనీసం రెండు, తర్వాత ఒక అమావాస్య ఉండే జాబితా */
function newMoonsNear(jd:number):number[]{
  const key=Math.floor(jd/29);
  const hit=_nmWindows.get(key);
  if(hit)return hit;
  const list=scanNewMoons(key*29-70,key*29+69);
  if(_nmWindows.size>400)_nmWindows.clear(); // మెమరీ పరిమితి (≈ 30 సంవత్సరాలు)
  _nmWindows.set(key,list);
  return list;
}
function rashiAt(jd: number): number {
  return Math.floor(mod360(sunLon(jd)-ayanamsa(jd))/30)%12;
}

// ══════════════════════════════════════════════
// ADHIKA / NIJA MASA (అమాంత)
// ఒక అమావాస్య నుంచి మరో అమావాస్య వరకు ఒక మాసం. ఆ మధ్యలో సూర్యుడు కొత్త రాశిలోకి ప్రవేశిస్తే
// (సంక్రాంతి) ఆ రాశి పేరుతో మాసం: మేషం → చైత్రం. సంక్రాంతి లేని మాసం అధిక మాసం, దాని పేరు
// తర్వాతి మాసానిదే; దాని తర్వాతి మాసం నిజ మాసం.
// FIX: ఖగోళ లెక్కలు సరిచేశాక పాత "ముందు నెల అధికం" సర్దుబాటు అక్కర్లేదు.
// 2026: మే 16 – జూన్ 15 అధిక జ్యేష్ఠ, జూన్ 15 – జూలై 14 నిజ జ్యేష్ఠ ✅
// ══════════════════════════════════════════════
function masaInfo(dt: Date): { idx: number; label: string } | null {
  const jd=julianDay(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0));
  const nms=newMoonsNear(jd);
  for(let i=1;i<nms.length;i++){
    if(jd>nms[i-1]&&jd<=nms[i]){
      const r0=rashiAt(nms[i-1]),r1=rashiAt(nms[i]);
      if(r0===r1){const idx=(r1+1)%12;return{idx,label:`అధిక ${MASA_TE[idx]}`};}
      const prevAdhika=i>=2&&rashiAt(nms[i-2])===r0;
      return{idx:r1,label:prevAdhika?`నిజ ${MASA_TE[r1]}`:MASA_TE[r1]};
    }
  }
  return null;
}
function getMasaLabel(dt: Date, mIdx: number): string {
  return masaInfo(dt)?.label??MASA_TE[mIdx];
}
function getMasaIndex(dt: Date, mIdx?: number): number {
  return masaInfo(dt)?.idx??((typeof mIdx==='number')?mIdx:getTeluguMasaIdx(dt));
}

// ── Sunrise / Sunset ──────────────────────────────────────────────────────
function getSunriseSunset(dt: Date,userLat?:number,userLon?:number):{sr:number;ss:number}{
  // ప్రదేశం ఇవ్వకపోతే: భారత్‌లో హైదరాబాద్ (ముందులాగే); విదేశాల్లో ఫోన్ time zone లోని నగరం (lib/panchangam/places.ts)
  if(userLat==null||userLon==null){const d=defaultPlace(dt);userLat=d.lat;userLon=d.lng;}
  const tz=-dt.getTimezoneOffset()/60;
  const noon=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0);
  const jd=julianDay(noon),n=jd-2451545.0;
  const L=mod360(280.46+0.9856474*n),g=mod360(357.528+0.9856003*n);
  const lam=mod360(L+1.915*Math.sin(toRad(g))+0.020*Math.sin(toRad(2*g)));
  const eps=23.439-0.0000004*n;
  const RA=Math.atan2(Math.cos(toRad(eps))*Math.sin(toRad(lam)),Math.cos(toRad(lam)))*180/Math.PI;
  const dec=Math.asin(Math.sin(toRad(eps))*Math.sin(toRad(lam)))*180/Math.PI;
  // FIX: wrap L−RA to ±180° (Sept→March it came out ≈360°, i.e. 24 h, so sunrise moved to the previous day)
  const eot=(((L-RA+540)%360)-180)*4;
  const ha=Math.acos((Math.sin(toRad(-0.833))-Math.sin(toRad(userLat))*Math.sin(toRad(dec)))/(Math.cos(toRad(userLat))*Math.cos(toRad(dec))))*180/Math.PI;
  const noon2=12-eot/60-(userLon-tz*15)/15;
  return{sr:noon2-ha/15,ss:noon2+ha/15};
}

// ── Time helpers ──────────────────────────────────────────────────────────
/** తెలుగు పంచాంగ పద్ధతి: ఉ = ఉదయం (4–12), మ = మధ్యాహ్నం (12–4), సా = సాయంత్రం (4–7), రా = రాత్రి */
function teSuffix(h:number):string{return h<4?"రా":h<12?"ఉ":h<16?"మ":h<19?"సా":"రా";}
function slotTime(sr:number,ss:number,slot:number):string{
  const h=(ss-sr)/8,s=sr+(slot-1)*h,e=s+h;
  // FIX: ముందు మొత్తం నిమిషాలకు round చేస్తాం ("11:60" రాకుండా)
  const fmt=(v:number)=>{const t=Math.round(v*60),H=Math.floor(t/60)%24,mm=t%60;return`${teSuffix(H)} ${String(H%12||12).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;};
  return`${fmt(s)} - ${fmt(e)}`;
}
// FIX: real end time. The old version added an average length to Date.now(), so the time
// depended on when you opened the page, and was wrong for any date other than today.
const sid=(jd:number)=>{const ay=ayanamsa(jd);return{s:mod360(sunLon(jd)-ay),m:mod360(moonLon(jd)-ay)};};
const tithiNo=(jd:number)=>{const{s,m}=sid(jd);return Math.floor(mod360(m-s)/12);};
const nakNo  =(jd:number)=>Math.floor(sid(jd).m/(360/27));
const yogaNo =(jd:number)=>{const{s,m}=sid(jd);return Math.floor(mod360(s+m)/(360/27));};
function findChange(startJD:number,fn:(jd:number)=>number):number{
  const w=getPanchangWasm();
  if(w){const kind=fn===tithiNo?0:fn===nakNo?1:fn===yogaNo?2:-1; if(kind>=0)return w.find_change(startJD,kind);}
  const v0=fn(startJD);let lo=startJD,hi=startJD;
  for(let i=0;i<120;i++){hi=lo+1/48;if(fn(hi)!==v0)break;lo=hi;}   // 30-min steps, up to 60 h
  for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(fn(mid)===v0)lo=mid;else hi=mid;}
  return hi;
}
/** ఈ రోజు సూర్యోదయం నుంచి రేపు సూర్యోదయం లోపు వచ్చే వర్జ్యం, అమృతకాలం (నక్షత్ర నిడివి ప్రకారం) */
function varjyaAmrita(srJd:number,base:Date){
  // ప్రస్తుత నక్షత్రం మొదలు, ముగింపు; తర్వాతి నక్షత్రం ముగింపు
  let start=srJd-1.2,end=findChange(start,nakNo);
  for(let i=0;i<4&&end<=srJd;i++){start=end;end=findChange(end+1e-5,nakNo);}
  const next=findChange(end+1e-5,nakNo);
  const n0=nakNo((start+end)/2),spans:[number,number,number][]=[[n0,start,end],[(n0+1)%27,end,next]];
  const day0=srJd,day1=srJd+1;
  const pick=(tbl:number[])=>{
    const out:string[]=[];
    for(const[n,a,b]of spans){
      const len=b-a,s0=a+(tbl[n]/60)*len,e0=s0+(4/60)*len;
      if(e0>day0&&s0<day1)out.push(`${jdLabel(s0,base)} - ${jdLabel(e0,base)} వరకు`);
    }
    return out.length?out.join(" మరియు "):"లేదు";
  };
  return{varjyam:pick(VARJYA_GHATI),amritakalam:pick(AMRITA_GHATI)};
}
function jdLabel(jd:number,base:Date):string{
  const d=jdToDate(jd),h=d.getHours(),m=d.getMinutes();
  const t=`${teSuffix(h)} ${String(h%12||12).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  return d.toDateString()===base.toDateString()?t:`${d.getDate()} ${MONTH_TE[d.getMonth()]} ${t}`;
}
function endLabel(end:Date,base:Date):string{
  const h=end.getHours(),m=end.getMinutes();
  const t=`${teSuffix(h)} ${String(h%12||12).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  const same=end.toDateString()===base.toDateString();
  return same?`${t} వరకు`:`${end.getDate()} ${MONTH_TE[end.getMonth()]} ${t} వరకు`;
}
function fmtHHMM(h:number):string{
  const t=((Math.round(h*60)%1440)+1440)%1440,hh=Math.floor(t/60),mm=t%60;
  return`${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;
}
function fmtT(h:number):string{
  const t=((Math.round(h*60)%1440)+1440)%1440,hh24=Math.floor(t/60),mm=t%60;
  // FIX: pre-dawn hours (4:00–5:59) now show ఉ (morning) instead of రా (night) —
  // matters now that Saturday's durmuhurtam can start right at sunrise (~5:30am)
  const suf=teSuffix(hh24);
  return`${suf} ${String(hh24%12||12).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;
}
function fmtRange(s:number,e:number):string{return`${fmtT(s)} - ${fmtT(e)} వరకు`;}

// ══════════════════════════════════════════════
// MAIN CALCULATION
// ══════════════════════════════════════════════
// Correct karana: 60-karana cycle with 4 fixed + 7 repeating×8
function karanaOf(diff:number):number{
  const kNum=Math.floor(diff/6)%60;
  if(kNum===0)return 10;          // కింస్తుఘ్న (fixed, first half Shukla Pratipada)
  if(kNum===57)return 7;          // శకుని (fixed)
  if(kNum===58)return 8;          // చతుష్పాద (fixed)
  if(kNum===59)return 9;          // నాగ (fixed)
  return(kNum-1)%7;               // repeating 7: బవ బాలవ కౌలవ తైతిల గర వణిజ విష్టి
}

export function calcForDate(dt:Date,userLat?:number,userLon?:number){
  // ── FIX 1: get sunrise first, then calculate panchanga AT sunrise ──
  const{sr,ss}=getSunriseSunset(dt,userLat,userLon);
  // Build a Date object at sunrise local time for JD calculation
  const srDt=new Date(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()).getTime()+sr*3600000);
  const jd=julianDay(srDt),ay=ayanamsa(jd);
  const sL=mod360(sunLon(jd)-ay),mL=mod360(moonLon(jd)-ay),diff=mod360(mL-sL);
  const tIdx=Math.floor(diff/12)%30,nIdx=Math.floor(mL/(360/27))%27;
  const yIdx=Math.floor(mod360(sL+mL)/(360/27))%27;
  // ── FIX 2: correct karana formula ──
  const kIdx=karanaOf(diff);
  // ── FIX 3: solar rashi uses noon JD (sun moves slowly, noon is fine) ──
  const noonJD=julianDay(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0));
  const solarMIdx=Math.floor(mod360(sunLon(noonJD)-ayanamsa(noonJD))/30)%12;
  const mIdx=getTeluguMasaIdx(dt);
  const vIdx=dt.getDay();
  const {varjyam,amritakalam}=varjyaAmrita(jd,dt);
  // ── FIX 4: durmuhurtam now uses the corrected weekday table (see DURMUHU_TABLE) ──
  const durmuhuRanges=durmuhurtamRanges(sr,ss,vIdx);
  // FIX: ఉత్తరాయణం = సూర్యుడు మకరం నుంచి మిథునం వరకు (మకర సంక్రాంతి నుంచి), నెల నుంచి కాదు
  const ayana=(sL>=270||sL<90)?"ఉత్తరాయణం":"దక్షిణాయనం";
  const tEnd=jdToDate(findChange(jd,tithiNo)),nEnd=jdToDate(findChange(jd,nakNo)),yEnd=jdToDate(findChange(jd,yogaNo));
  return{
    vara:VARA_FULL[vIdx],varaShort:VARA_SHORT[vIdx],varaLong:VARA_TE_LONG[vIdx],vIdx,
    tithi:TITHI_TE[tIdx],tithiNext:TITHI_TE[(tIdx+1)%30],
    tithiEnd:endLabel(tEnd,dt),
    paksha:tIdx<15?"శుక్ల పక్షం":"కృష్ణ పక్షం",pakshaS:tIdx<15?"శు":"కృ",
    pakshaFull:tIdx<15?"శుక్ల":"కృష్ణ", // spelled-out — used on the poster instead of "శు"/"కృ"
    nak:NAK_TE[nIdx],nakNext:NAK_TE[(nIdx+1)%27],nakEnd:endLabel(nEnd,dt),
    yoga:YOGA_TE[yIdx],yogaNext:YOGA_TE[(yIdx+1)%27],yogaEnd:endLabel(yEnd,dt),
    // FIX: తదుపరి కరణం = 6° తర్వాతి కరణం (విష్టి తర్వాత బవ వస్తుంది, శకుని కాదు)
    karana:KARANA_TE[kIdx],karana2:KARANA_TE[karanaOf(diff+6)],
    masa:getMasaLabel(dt,mIdx),
    ritu:RITU_TE[getMasaIndex(dt,mIdx)],ayana,
    sunRashi:RASHI_TE[solarMIdx],moonRashi:RASHI_TE[Math.floor(mL/30)%12],
    samvatsara:getSamvatsara(dt),
    sunrise:fmtHHMM(sr),sunset:fmtHHMM(ss),srH:sr,ssH:ss,
    rahuKaal:slotTime(sr,ss,RAHU_SLOT[vIdx]),
    yamaGanda:slotTime(sr,ss,YAMA_SLOT[vIdx]),
    guliKaal:slotTime(sr,ss,GULIKA_SLOT[vIdx]),
    varjyam,amritakalam,
    durmuhurtam:durmuhuRanges.map(([s,e])=>fmtRange(s,e)).join(" మరియు "),
  };
}

/** అయనాంశ తీసివేసిన సూర్య రేఖాంశం (రోజు మధ్యాహ్నం) — సంక్రమణం కనుక్కోవడానికి */
export function sunSiderealNoon(dt: Date): number {
  const jd=julianDay(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0));
  return mod360(sunLon(jd)-ayanamsa(jd));
}

/** గైడ్ కోసం: ఆ రోజు సూర్యోదయం దగ్గర ముడి సంఖ్యలు (JD, రేఖాంశాలు, అయనాంశ) */
export function rawAtSunrise(dt: Date, userLat?: number, userLon?: number) {
  const{sr}=getSunriseSunset(dt,userLat,userLon);
  const srDt=new Date(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()).getTime()+sr*3600000);
  const jd=julianDay(srDt),ay=ayanamsa(jd);
  const sunT=sunLon(jd),moonT=moonLon(jd);
  const s=mod360(sunT-ay),m=mod360(moonT-ay);
  return{jd,ay,sunT,moonT,sunSid:s,moonSid:m,diff:mod360(m-s),yogaSum:mod360(s+m)};
}

export type DayPanchang = ReturnType<typeof calcForDate>;

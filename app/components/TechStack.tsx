// "ఎలా తయారైంది?" — గురించి పేజీ (app/gurinchi) లో పూర్తి సాంకేతికత జాబితా.
// అన్నీ ఉచితం / ఓపెన్ సోర్స్. కొత్తది వాడితే ఇక్కడ ఒక వరుస చేర్చండి.

type Group = { title: string; rows: [string, string][] };

const GROUPS: Group[] = [
  {
    title: "వెబ్‌సైట్",
    rows: [
      ["Next.js 16, React 19", "పేజీలు, server routes — ఫోన్‌లోనూ వేగంగా"],
      ["TypeScript", "అన్ని పేజీలు, components"],
      ["యుక్తి (yuktai)", "మా సొంత UI, 170+ బొమ్మల (icons) లైబ్రరీ, రంగుల ఎంపిక, చదవగలిగే రంగు తేడా"],
      ["Sass, CSS", "రూపం, చీకటి / వెలుగు, మెనూ రంగులు"],
      ["TanStack Table, React Query", "తెలుగు పట్టికలు, data తేవడం"],
    ],
  },
  {
    title: "సర్వర్, Database",
    rows: [
      ["Python (Vercel function)", "ఒకే function లో అన్ని దారులు: పంచాంగం, శోధన, ఫాంట్లు, గీత, రచనలు, ప్రవేశం"],
      ["Neon PostgreSQL", "ఖాతా (ఐచ్ఛికం), రచనలు, admin ఆమోదం, ఆటల ప్రగతి; pgvector తో శోధన"],
      ["Redis / Vercel KV", "పేజీ సందర్శనలు, రోజువారీ పరిమితులు"],
    ],
  },
  {
    title: "AI",
    rows: [
      ["Groq (ఓపెన్ మోడల్స్), Vercel AI SDK", "రత్న ప్రశ్నోత్తరి, వ్యాసాలు, సూచనలు, admin సారాంశం"],
      ["LangGraph, LangChain", "సామెతల agent, చదువు సూచనలు"],
      ["RAG", "జవాబు సైట్ పాఠం నుంచే — ఉన్నది ఉన్నట్టే"],
      ["MCP server", "ఇతర AI సాధనాలు అక్షరం, పద్యం, పంచాంగం, సామెతలు అడగవచ్చు"],
      ["Cloudflare Workers AI", "పదాల కార్టూన్ బొమ్మలు (సందీప్ స్వంత prompting పద్ధతి)"],
    ],
  },
  {
    title: "తెలుగు మాట, వీడియో, OCR",
    rows: [
      ["Microsoft తెలుగు గొంతులు", "శ్రుతి (స్త్రీ), మోహన్ (పురుషుడు); అందకపోతే Google గొంతు"],
      ["FFmpeg", "\"ఈ రోజు తెలుగు\" వీడియో: ప్రతి భాగం ఒక slide, మాటతో"],
      ["Canvas", "పోస్టర్లు, slides గీయడం"],
      ["Tesseract.js", "లిపిమాల: ఫోటో నుంచి తెలుగు అక్షరాలు — మీ ఫోన్‌లోనే"],
      ["pdf-parse, mammoth", "PDF, Word నుంచి పాఠం"],
      ["jsPDF, docx, pptxgenjs, xlsx, JSZip", "PDF, Word, PowerPoint, Excel, EPUB గా దించుకోవడం"],
    ],
  },
  {
    title: "పంచాంగం",
    rows: [
      ["ఖగోళ గణితం (Meeus), లాహిరి అయనాంశ", "తిథి, నక్షత్రం, యోగం, కరణం, సూర్యోదయం, రాహుకాలం"],
      ["Rust → WebAssembly", "వేగమైన లెక్క; అదే లెక్క TypeScript లోనూ (వాజసనేయ సంధ్యలోనిదే)"],
      ["ఫోన్ సమయ మండలం, OpenStreetMap", "ప్రపంచంలో ఎక్కడ ఉన్నా మీ ఊరి సూర్యోదయం; ఊరి పేరు తెలుగులో"],
    ],
  },
  {
    title: "యాప్, గోప్యత, పరీక్షలు",
    rows: [
      ["PWA (Serwist), Android APK (TWA)", "ఇన్‌స్టాల్ చేసుకోవచ్చు, ఇంటర్నెట్ లేకున్నా కొన్ని పేజీలు"],
      ["Google ప్రవేశం (ఐచ్ఛికం)", "ఖాతా లేకుండానే అన్నీ వాడవచ్చు"],
      ["Vercel Analytics", "పేరు లేని సందర్శన గణాంకాలు మాత్రమే"],
      ["Playwright, Python పరీక్షలు", "140+ browser పరీక్షలు, 75 Python పరీక్షలు"],
      ["Vercel, GitHub Actions", "hosting; పరీక్షలు, APK, వారపు encrypted backup, రోజువారీ admin సారాంశం — తనంతట తానే"],
    ],
  },
];

export default function TechStack() {
  return (
    <div className="rb-techstack">
      <p className="rb-techstack__lead">అన్నీ ఉచిత, ఓపెన్ సోర్స్ సాధనాలు. మీ సమాచారం అమ్మము, దాచము.</p>
      {GROUPS.map((g) => (
        <details key={g.title} className="rb-techstack__group" open={g.title === "వెబ్‌సైట్"}>
          <summary>
            {g.title} <span className="rb-techstack__count">({g.rows.length})</span>
          </summary>
          <dl className="rb-about__tech">
            {g.rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </div>
  );
}

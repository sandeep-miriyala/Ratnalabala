"use client";

/* ═══════════════════════════════════════════════════════════════
   లిపిమాల — చిత్రం / పత్రం నుంచి తెలుగు అక్షరాలు (OCR)

   రెండు tabs:
     1. చిత్రం → అక్షరాలు: Tesseract.js (బ్రౌజర్‌లోనే; చిత్రం ఎక్కడికీ వెళ్ళదు). తెలుగు, లేదా తెలుగు + English.
        ముందు చిత్రాన్ని పెద్దది చేసి (కనీసం 1600px), బూడిద రంగు + contrast — తెలుగు గుణింతాలు బాగా వస్తాయి.
        ప్రగతి శాతం తెలుగు అంకెల్లో. ఫలితం: సరిచేయవచ్చు, వినవచ్చు (Microsoft గొంతు), TXT / Word / PDF /
        పోస్టర్ / HTML / EPUB / JSON / కాపీ.
     2. పత్రం విశ్లేషణ: PDF → ముఖ్య పదాలు, సారాంశం (server: /api/upload).

   ముందటి పేజీ సమస్యలు (సరిచేశాం):
     • tabs native బటన్లు — తెలుగు ఫాంట్ రాక బాక్సులు; ఇప్పుడు సాధారణ tabs, పెద్దవి.
     • "HTR (TrOCR)" ఎంపిక English మోడల్ — తెలుగు చదవదు; "PaddleOCR" కి server లేదు. రెండూ తీసేశాం.
     • next/image తో blob ప్రివ్యూ; ఎగుమతుల్లో escape లేదు; EPUB సరైన రూపంలో లేదు; emoji లు. */

import { useCallback, useEffect, useRef, useState } from "react";
import Tesseract, { type Worker } from "tesseract.js";
import JSZip from "jszip";
import { Document, Packer, Paragraph, TextRun } from "docx";
import {
  ImageIcon, FileIcon, UploadIcon, SearchIcon, StopIcon, DeleteIcon, CopyIcon, DownloadIcon, SpeakerIcon,
  CheckIcon, InfoIcon, DocumentScannerIcon,
} from "@yuktishaalaa/yuktai/icons";
import FileUploadManager from "./FileUploadManager";
import { TeluguOcrExplanation } from "./TeluguOcrExplanation";
import { toTeluguDigits } from "@/lib/teluguNumbers";
import { sayAll, stopSpeaking, chunkText } from "@/lib/speakTelugu";

const TELUGU_FONTS = [
  { label: "నోటో సాన్స్ తెలుగు", value: "'Noto Sans Telugu', sans-serif" },
  { label: "నోటో సెరిఫ్ తెలుగు", value: "'Noto Serif Telugu', serif" },
  { label: "పోతన 2000", value: "'Pothana2000', serif" },
];
const MAX_IMAGE_BYTES = 15_000_000;

type Tab = "image" | "document";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** OCR కి ముందు: చిన్న చిత్రం అయితే పెద్దది (కనీసం 1600px, గరిష్ఠం 2600px), బూడిద రంగు, contrast సాగదీయడం */
async function prepareImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const im = new window.Image();
      im.onload = () => ok(im);
      im.onerror = () => bad(new Error("చిత్రం తెరవలేకపోయాం."));
      im.src = url;
    });
    const scale = Math.min(2600 / img.width, Math.max(1, 1600 / img.width));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const px = data.data;
    // బూడిద రంగు + 2% / 98% వద్ద సాగదీయడం (మసక ఫోటోలకు)
    const hist = new Uint32Array(256);
    for (let i = 0; i < px.length; i += 4) {
      const g = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000;
      px[i] = px[i + 1] = px[i + 2] = g;
      hist[g | 0]++;
    }
    const total = w * h;
    let lo = 0;
    let hi = 255;
    for (let a = 0, s = 0; a < 256; a++) if ((s += hist[a]) > total * 0.02) { lo = a; break; }
    for (let a = 255, s = 0; a >= 0; a--) if ((s += hist[a]) > total * 0.02) { hi = a; break; }
    const span = Math.max(1, hi - lo);
    for (let i = 0; i < px.length; i += 4) {
      const v = Math.max(0, Math.min(255, ((px[i] - lo) * 255) / span));
      px[i] = px[i + 1] = px[i + 2] = v;
    }
    ctx.putImageData(data, 0, 0);
    return await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("చిత్రం సిద్ధం కాలేదు."))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* tesseract.js-core 7.0.0 "relaxed SIMD" build fails in new Chrome
   (missing DotProductSSE) — so we pick the plain SIMD / non-SIMD LSTM core ourselves. */
const CORE_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/";
const SIMD_TEST = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
function corePath(): string {
  let simd = false;
  try { simd = typeof WebAssembly === "object" && WebAssembly.validate(SIMD_TEST); } catch { simd = false; }
  return CORE_CDN + (simd ? "tesseract-core-simd-lstm.wasm.js" : "tesseract-core-lstm.wasm.js");
}

export default function TeluguOcrPage() {
  const [tab, setTab] = useState<Tab>("image");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [withEnglish, setWithEnglish] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [fontFamily, setFontFamily] = useState(TELUGU_FONTS[0].value);
  const [fontSize, setFontSize] = useState(22);
  const [lineSpacing, setLineSpacing] = useState(1.7);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const worker = useRef<Worker | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => () => {
    stopSpeaking();
    void worker.current?.terminate();
  }, []);

  const pick = (f?: File | null) => {
    setError("");
    setNote("");
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("చిత్రం (PNG / JPG / WEBP) మాత్రమే. PDF కోసం పక్కన ఉన్న \"పత్రం విశ్లేషణ\" tab.");
    if (f.size > MAX_IMAGE_BYTES) return setError("చిత్రం 15 MB లోపు ఉండాలి.");
    setFile(f);
    setText("");
    setPreview(URL.createObjectURL(f));
  };

  const run = async () => {
    if (!file) return;
    cancelled.current = false;
    setBusy(true);
    setError("");
    setNote("");
    setText("");
    setPct(0);
    try {
      setStep("చిత్రాన్ని సిద్ధం చేస్తున్నాం");
      const img = await prepareImage(file);
      const langs = withEnglish ? "tel+eng" : "tel";
      setStep("తెలుగు మోడల్ తెస్తున్నాం (మొదటిసారి మాత్రమే కొంచెం సమయం)");
      if (worker.current) await worker.current.terminate();
      worker.current = await Tesseract.createWorker(langs, 1, {
        corePath: corePath(),
        logger: (m: { status: string; progress: number }) => {
          if (cancelled.current) return;
          if (m.status === "recognizing text") {
            setStep("అక్షరాలు గుర్తిస్తున్నాం");
            setPct(Math.round(10 + m.progress * 90));
          } else if (/loading|initializ/.test(m.status)) setPct(Math.round(m.progress * 10));
        },
      });
      const { data } = await worker.current.recognize(img);
      if (cancelled.current) return;
      const out = (data.text || "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!out) setError("అక్షరాలు కనిపించలేదు. స్పష్టమైన, నిటారుగా ఉన్న ఫోటో ప్రయత్నించండి.");
      else {
        setText(out);
        const conf = Math.round(data.confidence ?? 0);
        setNote(conf ? `గుర్తింపు నమ్మకం సుమారు ${toTeluguDigits(conf)}%. ఒకసారి చదివి తప్పులు సరిచేయండి.` : "ఒకసారి చదివి తప్పులు సరిచేయండి.");
      }
    } catch (e) {
      if (!cancelled.current) {
        console.warn("lipimala OCR", e);
        setError("OCR విఫలమైంది. ఇంటర్నెట్ చూసి, పేజీ మళ్ళీ తెరిచి ప్రయత్నించండి.");
      }
    } finally {
      setBusy(false);
      setPct(null);
      setStep("");
    }
  };

  const cancel = async () => {
    cancelled.current = true;
    await worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    setPct(null);
    setStep("");
    setNote("ఆపేశాం.");
  };

  const clear = () => {
    void cancel();
    stopSpeaking();
    setSpeaking(false);
    setFile(null);
    setPreview(null);
    setText("");
    setError("");
    setNote("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const speak = async () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    await sayAll(chunkText(text), { voice: "female" }).catch(() => setError("మాట రాలేదు. ఇంటర్నెట్ చూడండి."));
    setSpeaking(false);
  };

  /* ── ఎగుమతులు ── */
  const stamp = () => new Date().toISOString().slice(0, 10);
  const save = (blob: Blob, name: string) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  const htmlDoc = () =>
    `<!DOCTYPE html><html lang="te"><head><meta charset="UTF-8"/><title>లిపిమాల — OCR</title><style>body{font-family:${fontFamily};font-size:${fontSize}px;line-height:${lineSpacing};padding:32px;max-width:800px;margin:auto}pre{white-space:pre-wrap;font-family:inherit}</style></head><body><h1>లిపిమాల — OCR</h1><pre>${esc(text)}</pre><p style="color:#666;font-size:13px">రత్నాలబాల · ${stamp()}</p></body></html>`;
  const exportTXT = () => save(new Blob([text], { type: "text/plain;charset=utf-8" }), `lipimala-${stamp()}.txt`);
  const exportHTML = () => save(new Blob([htmlDoc()], { type: "text/html;charset=utf-8" }), `lipimala-${stamp()}.html`);
  const exportJSON = () => save(new Blob([JSON.stringify({ language: withEnglish ? "te+en" : "te", generatedAt: new Date().toISOString(), text }, null, 2)], { type: "application/json" }), `lipimala-${stamp()}.json`);
  const exportPDF = () => {
    const w = window.open("", "_blank");
    if (!w) return setError("కొత్త ట్యాబ్ తెరవలేకపోయాం (pop-up ఆపారేమో). HTML దించుకుని ముద్రించండి.");
    w.document.write(htmlDoc());
    w.document.close();
    w.onload = () => w.print();
  };
  const exportWord = async () => {
    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ children: [new TextRun({ text: "లిపిమాల — OCR", bold: true, size: 32 })] }),
          new Paragraph({ text: "" }),
          ...text.split("\n").map((l) => new Paragraph({ children: [new TextRun({ text: l, size: fontSize * 2 })] })),
        ],
      }],
    });
    save(await Packer.toBlob(doc), `lipimala-${stamp()}.docx`);
  };
  /** సరైన EPUB 3 (mimetype మొదట, compress లేకుండా; container.xml; package.opf; nav) */
  const exportEPUB = async () => {
    const zip = new JSZip();
    zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
    zip.file("META-INF/container.xml", `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
    const id = `urn:uuid:${crypto.randomUUID()}`;
    zip.file("OEBPS/package.opf", `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="te"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>లిపిమాల — OCR</dc:title><dc:language>te</dc:language><meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="c" href="content.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c"/></spine></package>`);
    zip.file("OEBPS/nav.xhtml", `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="te"><head><title>విషయ సూచిక</title></head><body><nav epub:type="toc"><ol><li><a href="content.xhtml">లిపిమాల — OCR</a></li></ol></nav></body></html>`);
    zip.file("OEBPS/content.xhtml", `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xml:lang="te"><head><title>లిపిమాల — OCR</title></head><body><h1>లిపిమాల — OCR</h1>${text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br/>")}</p>`).join("")}</body></html>`);
    save(await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" }), `lipimala-${stamp()}.epub`);
  };
  const exportPNG = () => {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    const W = 1080;
    const pad = 64;
    ctx.font = `${fontSize * 1.5}px ${fontFamily}`;
    const lines: string[] = [];
    for (const para of text.split("\n")) {
      let cur = "";
      for (const w of para.split(" ")) {
        const t = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(t).width > W - pad * 2 && cur) {
          lines.push(cur);
          cur = w;
        } else cur = t;
      }
      lines.push(cur);
    }
    const lh = fontSize * 1.5 * lineSpacing;
    c.width = W;
    c.height = Math.min(8000, pad * 2 + 90 + lines.length * lh + 60);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, c.height);
    ctx.fillStyle = "#1f4e8c";
    ctx.fillRect(0, 0, W, 12);
    ctx.font = `700 44px ${fontFamily}`;
    ctx.textBaseline = "top";
    ctx.fillText("లిపిమాల — OCR", pad, pad);
    ctx.fillStyle = "#111111";
    ctx.font = `${fontSize * 1.5}px ${fontFamily}`;
    lines.forEach((l, i) => ctx.fillText(l, pad, pad + 90 + i * lh));
    ctx.fillStyle = "#555555";
    ctx.font = `24px ${fontFamily}`;
    ctx.fillText("ratnalabala.vercel.app", pad, c.height - 50);
    c.toBlob((b) => b && save(b, `lipimala-${stamp()}.png`), "image/png");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setNote("కాపీ అయింది.");
    } catch {
      setError("కాపీ కాలేదు. పెట్టెలో అన్నీ ఎంచుకుని కాపీ చేయండి.");
    }
  };

  const onKeyTabs = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setTab((t) => (t === "image" ? "document" : "image"));
      window.setTimeout(() => (document.querySelector('.rb-ocr__tabs [aria-selected="true"]') as HTMLElement | null)?.focus(), 0);
    }
  }, []);

  return (
    <div className="rb-ocr">
      <h1 className="rb-page-title">లిపిమాల</h1>
      <p className="rb-ocr__lead">చిత్రం లేదా పత్రం నుంచి తెలుగు అక్షరాలు (OCR). చిత్రం మీ ఫోన్‌లోనే చదువుతాం, ఎక్కడికీ పంపము.</p>

      <div className="rb-ocr__tabs" role="tablist" aria-label="లిపిమాల" onKeyDown={onKeyTabs}>
        <button type="button" role="tab" id="ocr-tab-image" aria-controls="ocr-panel" aria-selected={tab === "image"} tabIndex={tab === "image" ? 0 : -1} onClick={() => setTab("image")}>
          <ImageIcon size={22} aria-hidden="true" /> చిత్రం → అక్షరాలు
        </button>
        <button type="button" role="tab" id="ocr-tab-doc" aria-controls="ocr-panel" aria-selected={tab === "document"} tabIndex={tab === "document" ? 0 : -1} onClick={() => setTab("document")}>
          <FileIcon size={22} aria-hidden="true" /> పత్రం విశ్లేషణ (PDF)
        </button>
      </div>

      <div id="ocr-panel" role="tabpanel" aria-labelledby={tab === "image" ? "ocr-tab-image" : "ocr-tab-doc"}>
        {tab === "document" ? (
          <FileUploadManager />
        ) : (
          <div className="rb-ocr__panel">
            <div
              className={`rb-ocr__drop${dragOver ? " is-over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                pick(e.dataTransfer.files?.[0]);
              }}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="ఎంచుకున్న చిత్రం" className="rb-ocr__preview" />
              ) : (
                <DocumentScannerIcon size={56} aria-hidden="true" />
              )}
              <button type="button" className="rb-ocr__btn is-main" onClick={() => inputRef.current?.click()} disabled={busy}>
                <UploadIcon size={20} aria-hidden="true" /> {file ? "వేరే చిత్రం" : "చిత్రం ఎంచుకోండి"}
              </button>
              <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
              <p className="rb-ocr__hint">{file ? file.name : "లేదా ఇక్కడికి లాగి వదలండి · PNG / JPG / WEBP · ఫోన్ కెమెరా ఫోటో కూడా"}</p>
            </div>

            <label className="rb-ocr__check">
              <input type="checkbox" checked={withEnglish} onChange={(e) => setWithEnglish(e.target.checked)} disabled={busy} />
              <span>మధ్యలో English పదాలు కూడా ఉన్నాయి (తెలుగు + English)</span>
            </label>

            <div className="rb-ocr__row">
              <button type="button" className="rb-ocr__btn is-main" onClick={() => void run()} disabled={!file || busy}>
                <SearchIcon size={20} aria-hidden="true" /> అక్షరాలు తీయండి
              </button>
              {busy && (
                <button type="button" className="rb-ocr__btn" onClick={() => void cancel()}>
                  <StopIcon size={20} aria-hidden="true" /> ఆపండి
                </button>
              )}
              {(file || text) && !busy && (
                <button type="button" className="rb-ocr__btn" onClick={clear}>
                  <DeleteIcon size={20} aria-hidden="true" /> క్లియర్
                </button>
              )}
            </div>

            {pct !== null && (
              <div className="rb-vprog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct} శాతం — ${step}`}>
                <div className="rb-vprog__top">
                  <span className="rb-vprog__step">{step}…</span>
                  <b className="rb-vprog__pct">{toTeluguDigits(pct)}% పూర్తయింది</b>
                </div>
                <div className="rb-vprog__bar">
                  <span style={{ width: `${pct}%` }} />
                </div>
              </div>
            )}
            {error && <p className="rb-ocr__msg is-bad" role="alert">{error}</p>}
            {note && !error && <p className="rb-ocr__msg" role="status"><InfoIcon size={18} aria-hidden="true" /> {note}</p>}

            {text && (
              <section className="rb-ocr__result" aria-labelledby="ocr-result-h">
                <h2 id="ocr-result-h" className="rb-ocr__h2">
                  <CheckIcon size={22} aria-hidden="true" /> వచ్చిన అక్షరాలు
                </h2>
                <div className="rb-ocr__style">
                  <label>
                    <span>ఫాంట్</span>
                    <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                      {TELUGU_FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </label>
                  <label>
                    <span>పరిమాణం {toTeluguDigits(fontSize)}</span>
                    <input type="range" min={16} max={36} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                  </label>
                  <label>
                    <span>వరుస అంతరం</span>
                    <input type="range" min={1.3} max={2.4} step={0.1} value={lineSpacing} onChange={(e) => setLineSpacing(Number(e.target.value))} />
                  </label>
                </div>
                <textarea
                  className="rb-ocr__text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  lang="te"
                  aria-label="వచ్చిన అక్షరాలు (సరిచేయవచ్చు)"
                  style={{ fontFamily, fontSize, lineHeight: lineSpacing }}
                />
                <div className="rb-ocr__row">
                  <button type="button" className="rb-ocr__btn is-main" onClick={() => void speak()}>
                    {speaking ? <StopIcon size={20} aria-hidden="true" /> : <SpeakerIcon size={20} aria-hidden="true" />} {speaking ? "ఆపు" : "వినండి"}
                  </button>
                  <button type="button" className="rb-ocr__btn" onClick={() => void copy()}>
                    <CopyIcon size={20} aria-hidden="true" /> కాపీ
                  </button>
                </div>
                <h3 className="rb-ocr__h3">
                  <DownloadIcon size={20} aria-hidden="true" /> దించుకోండి
                </h3>
                <div className="rb-ocr__chips">
                  <button type="button" onClick={exportTXT}>TXT</button>
                  <button type="button" onClick={() => void exportWord()}>Word (.docx)</button>
                  <button type="button" onClick={exportPDF}>PDF (ముద్రణ)</button>
                  <button type="button" onClick={exportPNG}>పోస్టర్ (PNG)</button>
                  <button type="button" onClick={exportHTML}>HTML</button>
                  <button type="button" onClick={() => void exportEPUB()}>EPUB</button>
                  <button type="button" onClick={exportJSON}>JSON</button>
                </div>
              </section>
            )}

            <details className="rb-ocr__more">
              <summary>మంచి ఫలితం కోసం చిట్కాలు</summary>
              <ul>
                <li>పేజీ నిటారుగా, వెలుతురులో, నీడ లేకుండా ఫోటో తీయండి.</li>
                <li>ఒక ఫోటోలో ఒక పేజీ; అక్షరాలు పెద్దగా కనిపించేలా దగ్గరగా.</li>
                <li>Unicode లో టైప్ చేసిన పత్రాలకు చాలా బాగా; పాత ముద్రణ, చేతిరాతకు తప్పులు ఎక్కువ — ఒకసారి చదివి సరిచేయండి.</li>
                <li>
                  ఇంజన్: Tesseract.js (Apache 2.0), తెలుగు మోడల్ మొదటిసారి సుమారు 10 MB దిగుతుంది, తర్వాత బ్రౌజర్‌లోనే ఉంటుంది.
                  చేతిరాత (HTR), PaddleOCR వంటివి ఇంకా తెలుగుకు బ్రౌజర్‌లో అందుబాటులో లేవు, అందుకే ఇక్కడ లేవు.
                </li>
              </ul>
            </details>
          </div>
        )}
      </div>

      <details className="rb-ocr__more">
        <summary>లిపిమాల గురించి, OCR అంటే ఏమిటి?</summary>
        <TeluguOcrExplanation />
      </details>
    </div>
  );
}

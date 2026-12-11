"use client";

/* మీ రచన పంపండి — Google తో ప్రవేశించిన వారు మాత్రమే.
   1. శీర్షిక, రకం   2. పాఠం అతికించండి లేదా PDF / Word ఫైల్ ఇవ్వండి (అక్షరాలు తనంతట తానే పెట్టెలోకి)
   3. "ఇది నా రచన" ఒప్పుకోలు → పంపండి. admin ఆమోదించాక "మీ రచనలు" లో అందరికీ కనిపిస్తుంది.
   సర్వర్: api/_writings.py (పరిమితులు అక్కడే మళ్ళీ చూస్తాం). */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SendIcon, UploadIcon, FileIcon, CheckIcon, ClockIcon, DeleteIcon, LoginIcon, CloseIcon } from "@yuktishaalaa/yuktai/icons";
import { useUser, signInHref } from "@/lib/useUser";

export const KINDS: Record<string, string> = { vyasam: "వ్యాసం", katha: "కథ", kavita: "కవిత", pustakam: "పుస్తకం", itara: "ఇతర" };
const STATUS_TE = { pending: "admin చూడాల్సి ఉంది", approved: "ప్రచురించారు", rejected: "తీసుకోలేదు" } as const;
const BODY_MIN = 100;
const BODY_MAX = 60_000;
const PDF_MAX = 2_500_000;

type Mine = { id: number; title: string; kind: string; status: keyof typeof STATUS_TE; note: string | null; created_at: string; chars: number; has_pdf: boolean };

function teluguShare(text: string) {
  const te = (text.match(/[ఀ-౿]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return te + en ? te / (te + en) : 0;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("ఫైల్ చదవలేకపోయాం."));
    r.readAsDataURL(file);
  });
}

async function post(endpoint: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await fetch(`/api/main?endpoint=${endpoint}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    return r.ok ? { ok: true } : { ok: false, error: d.error || "పంపలేకపోయాం. మళ్ళీ ప్రయత్నించండి." };
  } catch {
    return { ok: false, error: "ఇంటర్నెట్ లేదు. మళ్ళీ ప్రయత్నించండి." };
  }
}

/** నేను పంపినవి — నా పేజీలోనూ వాడతాం */
export function MyWritings({ refreshKey = 0 }: { refreshKey?: number }) {
  const [items, setItems] = useState<Mine[] | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/main?endpoint=user_writings", { credentials: "same-origin", cache: "no-store" });
      setItems(r.ok ? (((await r.json()) as { writings?: Mine[] }).writings ?? []) : []);
    } catch {
      setItems([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  if (!items || items.length === 0) return null;
  return (
    <div className="rb-pk__mine">
      <h3 className="rb-pk__h3">నేను పంపిన రచనలు ({items.length})</h3>
      <ul>
        {items.map((w) => (
          <li key={w.id}>
            <span className="rb-pk__mine-title">
              {w.status === "approved" ? <Link href={`/pustakamala?r=${w.id}`}>{w.title}</Link> : w.title}
              <small>
                {KINDS[w.kind] ?? w.kind}
                {w.has_pdf ? " · PDF" : ""}
                {w.chars ? ` · ${w.chars.toLocaleString("en-IN")} అక్షరాలు` : ""}
              </small>
              {w.note && <small className="rb-pk__mine-note">admin: {w.note}</small>}
            </span>
            <span className={`rb-me__chip is-${w.status}`}>
              {w.status === "pending" ? <ClockIcon size={14} aria-hidden="true" /> : w.status === "approved" ? <CheckIcon size={14} aria-hidden="true" /> : null}
              {STATUS_TE[w.status]}
            </span>
            {w.status !== "approved" && (
              <button
                type="button"
                className="rb-me__icon"
                aria-label={`${w.title} తీసేయి`}
                onClick={async () => {
                  const r = await post("user_writing_delete", { id: w.id });
                  if (r.ok) void load();
                }}
              >
                <DeleteIcon size={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SendWriting() {
  const { ready, enabled, user } = useUser();
  const [href, setHref] = useState("/api/auth/google/start?next=%2Fpustakamala%3Ftab%3Dpampandi");
  useEffect(() => setHref(signInHref("/pustakamala?tab=pampandi")), []);

  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("vyasam");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [pdf, setPdf] = useState<{ name: string; data: string; size: number } | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<"" | "file" | "send">("");
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [sentCount, setSentCount] = useState(0);

  useEffect(() => {
    if (user && !author) setAuthor([user.first_name, user.last_name].filter(Boolean).join(" ") || user.name);
  }, [user, author]);

  const pickFile = async (file?: File) => {
    if (!file) return;
    setMsg(null);
    if (file.size > 4_000_000) return setMsg({ text: "ఫైల్ 4 MB లోపు ఉండాలి.", bad: true });
    setBusy("file");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    try {
      // 1. అక్షరాలు తీయడం (PDF / Word / txt)
      const form = new FormData();
      form.append("file", file);
      const r = await fetch("/api/pdf-text", { method: "POST", body: form });
      const d = (await r.json().catch(() => ({}))) as { text?: string; telugu?: number; error?: string; truncated?: boolean };
      // 2. PDF అయితే ఫైల్ కూడా జత (2.5 MB లోపు) — చదివేవారు అసలు PDF చూడవచ్చు
      if (isPdf && file.size <= PDF_MAX) setPdf({ name: file.name, data: await readAsDataUrl(file), size: file.size });
      else if (isPdf) setPdf(null);
      if (!r.ok) {
        setMsg({ text: `${d.error || "అక్షరాలు తీయలేకపోయాం."}${isPdf && file.size <= PDF_MAX ? " PDF మాత్రం జత చేశాం." : ""}`, bad: true });
        return;
      }
      const text = (d.text || "").trim();
      const good = text.length >= 50 && (d.telugu ?? 0) >= 0.5;
      if (good) {
        setBody(text);
        if (!title) setTitle(file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").slice(0, 150));
        setMsg({ text: `ఫైల్ నుంచి ${text.length.toLocaleString("en-IN")} అక్షరాలు వచ్చాయి. ఒకసారి చదివి తప్పులు సరిచేయండి.${d.truncated ? " (మొదటి 60,000 అక్షరాలు మాత్రమే.)" : ""}` });
      } else {
        setMsg({
          text: isPdf && file.size <= PDF_MAX
            ? "ఈ PDF నుంచి తెలుగు అక్షరాలు సరిగ్గా రాలేదు (స్కాన్ / పాత ఫాంట్). PDF జత చేశాం — కావాలంటే పాఠం కింద టైప్ చేయండి లేదా అతికించండి."
            : "ఈ ఫైల్ నుంచి తెలుగు అక్షరాలు సరిగ్గా రాలేదు. పాఠం కింద అతికించండి.",
          bad: !(isPdf && file.size <= PDF_MAX),
        });
      }
      if (isPdf && file.size > PDF_MAX) setMsg((m) => ({ text: `${m?.text ?? ""} PDF 2.5 MB కంటే పెద్దది, అందుకే జత చేయలేదు.`.trim(), bad: m?.bad }));
    } catch {
      setMsg({ text: "ఫైల్ పంపలేకపోయాం. ఇంటర్నెట్ చూడండి.", bad: true });
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const text = body.trim();
  const share = text ? teluguShare(text) : 1;
  const problems: string[] = [];
  if (title.trim().length < 3) problems.push("శీర్షిక రాయండి");
  if (!pdf && text.length < BODY_MIN) problems.push(`పాఠం కనీసం ${BODY_MIN} అక్షరాలు (లేదా PDF)`);
  if (text.length > BODY_MAX) problems.push(`పాఠం ${BODY_MAX.toLocaleString("en-IN")} అక్షరాల లోపు`);
  if (text && share < 0.5) problems.push("పాఠం ఎక్కువగా తెలుగులో ఉండాలి");
  if (!consent) problems.push("ఒప్పుకోలు గుర్తు పెట్టండి");

  const send = async () => {
    if (problems.length) return;
    setBusy("send");
    setMsg(null);
    const r = await post("user_writing", { title: title.trim(), kind, author: author.trim(), body: text, pdf: pdf?.data ?? null, consent });
    setBusy("");
    if (r.ok) {
      setMsg({ text: `"${title.trim()}" పంపాం. admin చదివి ఆమోదించాక "మీ రచనలు" లో అందరికీ కనిపిస్తుంది. ధన్యవాదాలు!` });
      setTitle("");
      setBody("");
      setPdf(null);
      setConsent(false);
      setSentCount((n) => n + 1);
    } else setMsg({ text: r.error!, bad: true });
  };

  if (!ready) return <p className="rb-pk__hint" role="status">తెరుస్తోంది…</p>;

  if (!user)
    return (
      <section className="rb-pk__send rb-pk__send--in" aria-labelledby="pk-send-h">
        <h2 id="pk-send-h" className="rb-pk__h2">మీ రచన పంపండి</h2>
        <p>వ్యాసం, కథ, కవిత, పుస్తకం — తెలుగులో మీరు రాసినది పంపండి. admin చదివి ఆమోదించాక ఇక్కడ అందరూ చదవవచ్చు, వినవచ్చు.</p>
        <p>పంపడానికి Google తో ప్రవేశించాలి (మీ పేరు రచయితగా చూపడానికి, తప్పుడు పంపకాలు ఆపడానికి).</p>
        <a href={href} className="rb-user__signin">
          <LoginIcon size={18} aria-hidden="true" /> Google తో ప్రవేశించండి
        </a>
        {!enabled && <p className="rb-pk__hint">Google ప్రవేశం ఇంకా ఏర్పాటు కాలేదు.</p>}
      </section>
    );

  return (
    <section className="rb-pk__send" aria-labelledby="pk-send-h">
      <h2 id="pk-send-h" className="rb-pk__h2">మీ రచన పంపండి</h2>
      <p className="rb-pk__hint rb-pk__hint--left">admin చదివి ఆమోదించాకే అందరికీ కనిపిస్తుంది. రోజుకు 5 వరకు.</p>

      <label className="rb-me__field">
        <span>శీర్షిక</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} lang="te" placeholder="ఉదా: మా ఊరి చెరువు" />
      </label>

      <div className="rb-pk__row2">
        <fieldset className="rb-pk__kinds">
          <legend>రకం</legend>
          {Object.entries(KINDS).map(([k, label]) => (
            <label key={k} className={kind === k ? "is-on" : undefined}>
              <input type="radio" name="pk-kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="rb-me__field">
          <span>రచయిత పేరు (ఇలా కనిపిస్తుంది)</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={100} lang="te" />
        </label>
      </div>

      <div className="rb-pk__file">
        <button type="button" className="rb-me__btn" onClick={() => fileRef.current?.click()} disabled={busy === "file"}>
          <UploadIcon size={18} aria-hidden="true" /> {busy === "file" ? "అక్షరాలు తీస్తోంది…" : "PDF / Word ఫైల్ నుంచి"}
        </button>
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,application/pdf" hidden onChange={(e) => void pickFile(e.target.files?.[0])} />
        {pdf && (
          <span className="rb-pk__chip">
            <FileIcon size={16} aria-hidden="true" /> {pdf.name} ({Math.round(pdf.size / 1024)} KB)
            <button type="button" aria-label="PDF తీసేయి" onClick={() => setPdf(null)}>
              <CloseIcon size={16} />
            </button>
          </span>
        )}
        <span className="rb-pk__hint rb-pk__hint--left">లేదా కింద టైప్ చేయండి / అతికించండి.</span>
      </div>

      <label className="rb-me__field">
        <span>
          పాఠం <small className="rb-pk__count">{text.length.toLocaleString("en-IN")} అక్షరాలు</small>
        </span>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} lang="te" placeholder="మీ రచన ఇక్కడ. పేరాల మధ్య ఒక ఖాళీ లైన్ వదలండి." />
      </label>
      {text.length > 0 && share < 0.5 && <p className="rb-pk__msg is-bad">పాఠంలో తెలుగు తక్కువగా ఉంది ({Math.round(share * 100)}%). విరిగిన అక్షరాలు వస్తే తీసేసి PDF మాత్రమే పంపండి.</p>}

      <label className="rb-pk__consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>ఇది నా రచన (లేదా ప్రచురించే అనుమతి నాకుంది). రత్నాలబాలలో ఉచితంగా అందరూ చదవడానికి, వినడానికి ఒప్పుకుంటున్నాను.</span>
      </label>

      <div className="rb-pk__sendrow">
        <button type="button" className="rb-me__btn is-main" onClick={() => void send()} disabled={!!busy || problems.length > 0}>
          <SendIcon size={18} aria-hidden="true" /> {busy === "send" ? "పంపుతోంది…" : "admin కు పంపండి"}
        </button>
        {problems.length > 0 && <span className="rb-pk__hint rb-pk__hint--left">ఇంకా: {problems.join(" · ")}</span>}
      </div>
      {msg && (
        <p className={`rb-pk__msg${msg.bad ? " is-bad" : " is-good"}`} role={msg.bad ? "alert" : "status"}>
          {msg.text}
        </p>
      )}
      <MyWritings refreshKey={sentCount} />
    </section>
  );
}

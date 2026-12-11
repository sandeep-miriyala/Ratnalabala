"use client";

/* నా పేజీ — Google తో ప్రవేశించాక. సరళంగా, నాలుగు పెట్టెలు:
   1. నా ఫోటో   2. నా అక్షరాలు (settings)   3. పదం కోసం బొమ్మ పంపండి   4. నా రచనలు   5. నా ఖాతా
   అన్నీ ఐచ్ఛికం. బొమ్మలు browser లోనే చిన్నవిగా చేసి పంపుతాం (lib/imageResize). */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  PersonIcon,
  ImageIcon,
  UploadIcon,
  DeleteIcon,
  LogoutIcon,
  FontIcon,
  SunIcon,
  MoonIcon,
  PlusIcon,
  MinusIcon,
  SendIcon,
  CheckIcon,
  ClockIcon,
  LoginIcon,
  ShieldCheckIcon,
  PenIcon,
} from "@yuktishaalaa/yuktai/icons";
import { useUser, refreshUser, signInHref } from "@/lib/useUser";
import { shrinkImage } from "@/lib/imageResize";
import { applySettings, currentSettings, type AccountSettings } from "@/lib/accountSettings";
import { useTeluguFonts } from "@/lib/teluguFonts";
import { MyWritings } from "@/app/pustakamala/SendWriting";

type Sent = { id: number; word: string; status: "pending" | "approved" | "rejected"; created_at: string };

const STATUS_TE: Record<Sent["status"], string> = { pending: "చూడాల్సి ఉంది", approved: "ఆమోదించారు", rejected: "తీసుకోలేదు" };

async function postJSON(endpoint: string, body: unknown): Promise<{ ok: boolean; error?: string; settings?: AccountSettings }> {
  try {
    const r = await fetch(`/api/main?endpoint=${endpoint}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const d = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, ...d } : { ok: false, error: d.error || "కుదరలేదు. మళ్ళీ ప్రయత్నించండి." };
  } catch {
    return { ok: false, error: "ఇంటర్నెట్ లేదు. మళ్ళీ ప్రయత్నించండి." };
  }
}

function dateTe(iso: string) {
  // Postgres "2026-12-01 10:00:00.12+00" → JS కు "+00:00" కావాలి
  const d = new Date(iso.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("te-IN", { day: "numeric", month: "long", year: "numeric" });
}

/* ── 1. నా ఫోటో ── */
function PhotoCard({ picture, hasPhoto, initial }: { picture: string; hasPhoto: boolean; initial: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setMsg(null);
    try {
      setPreview(await shrinkImage(file, 256, true));
    } catch (e) {
      setMsg({ text: (e as Error).message, bad: true });
    }
  };
  const save = async () => {
    if (!preview) return;
    setBusy(true);
    const r = await postJSON("user_photo", { image: preview });
    setBusy(false);
    if (r.ok) {
      setPreview(null);
      setMsg({ text: "ఫోటో మారింది." });
      await refreshUser();
    } else setMsg({ text: r.error!, bad: true });
  };
  const remove = async () => {
    setBusy(true);
    const r = await postJSON("user_photo_delete", {});
    setBusy(false);
    setMsg(r.ok ? { text: "ఫోటో తీసేశాం." } : { text: r.error!, bad: true });
    if (r.ok) await refreshUser();
  };

  const shown = preview || picture;
  return (
    <section className="rb-me__card" aria-labelledby="me-photo">
      <h2 id="me-photo" className="rb-me__h">
        <ImageIcon size={22} aria-hidden="true" /> నా ఫోటో
      </h2>
      <div className="rb-me__photo-row">
        <span className="rb-me__photo" aria-hidden={!shown}>
          {shown ? <img src={shown} alt={preview ? "కొత్త ఫోటో (ఇంకా దాచలేదు)" : "నా ఫోటో"} /> : <span>{initial}</span>}
        </span>
        <div className="rb-me__actions">
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
          {!preview ? (
            <button type="button" className="rb-me__btn is-main" onClick={() => input.current?.click()} disabled={busy}>
              <UploadIcon size={18} aria-hidden="true" /> ఫోటో ఎంచుకోండి
            </button>
          ) : (
            <>
              <button type="button" className="rb-me__btn is-main" onClick={() => void save()} disabled={busy}>
                <CheckIcon size={18} aria-hidden="true" /> {busy ? "దాస్తోంది…" : "ఈ ఫోటో దాచు"}
              </button>
              <button type="button" className="rb-me__btn" onClick={() => setPreview(null)} disabled={busy}>
                వద్దు
              </button>
            </>
          )}
          {hasPhoto && !preview && (
            <button type="button" className="rb-me__btn is-quiet" onClick={() => void remove()} disabled={busy}>
              <DeleteIcon size={18} aria-hidden="true" /> తీసేయి
            </button>
          )}
        </div>
      </div>
      <p className="rb-me__hint">ఫోన్ ఫోటో అయినా సరే — మేమే చిన్నదిగా (256px) చేస్తాం. ఇది మీకు, admin కు మాత్రమే కనిపిస్తుంది.</p>
      {msg && (
        <p className={`rb-me__msg${msg.bad ? " is-bad" : ""}`} role={msg.bad ? "alert" : "status"}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

/* ── 2. నా అక్షరాలు, రంగు (settings) ── */
function SettingsCard({ saved }: { saved: AccountSettings }) {
  const { fonts } = useTeluguFonts();
  const [now, setNow] = useState<AccountSettings>({});
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  // ఫాంట్ ఫైల్ లోడ్ అయ్యాక data-rb-font మారుతుంది: కొద్దిసేపు ఆగి మళ్ళీ చదువుతాం
  const reread = useCallback(() => window.setTimeout(() => setNow(currentSettings()), 400), []);
  useEffect(() => {
    setNow(currentSettings());
    const mo = new MutationObserver(() => setNow(currentSettings()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-rb-font", "data-rb-size"] });
    return () => mo.disconnect();
  }, []);

  const change = (s: AccountSettings) => {
    applySettings(s);
    setMsg(null);
    reread();
  };
  const size = now.size ?? 1;
  const save = async () => {
    setBusy(true);
    const r = await postJSON("user_settings", { settings: currentSettings() });
    setBusy(false);
    setMsg(r.ok ? { text: "దాచాం. ఏ ఫోన్ / కంప్యూటర్‌లో ప్రవేశించినా ఇవే వస్తాయి." } : { text: r.error!, bad: true });
    if (r.ok) await refreshUser();
  };
  const fontLabel = (v?: string) => fonts.find((f) => f.value === v)?.label ?? v ?? "—";

  return (
    <section className="rb-me__card" aria-labelledby="me-settings">
      <h2 id="me-settings" className="rb-me__h">
        <FontIcon size={22} aria-hidden="true" /> నా అక్షరాలు, రంగు
      </h2>

      <label className="rb-me__row">
        <span>ఫాంట్</span>
        <select value={now.font ?? ""} onChange={(e) => change({ font: e.target.value })}>
          {!now.font && <option value="">—</option>}
          {/* ఇప్పటి ఫాంట్ జాబితాలో ఇంకా లేకపోతే (జాబితా లోడ్ అవుతుంటే) అదొక్కటైనా చూపించాలి */}
          {now.font && !fonts.some((f) => f.value === now.font) && <option value={now.font}>{now.font}</option>}
          {fonts
            .filter((f) => f.kind !== "upload" && f.kind !== "device")
            .map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
        </select>
      </label>

      <div className="rb-me__row" role="group" aria-label="అక్షర పరిమాణం">
        <span>అక్షర పరిమాణం</span>
        <span className="rb-me__stepper">
          <button type="button" aria-label="చిన్నగా" onClick={() => change({ size: Math.max(0.8, Math.round((size - 0.1) * 10) / 10) })}>
            <MinusIcon size={18} />
          </button>
          <b>{Math.round(size * 100)}%</b>
          <button type="button" aria-label="పెద్దగా" onClick={() => change({ size: Math.min(2, Math.round((size + 0.1) * 10) / 10) })}>
            <PlusIcon size={18} />
          </button>
        </span>
      </div>

      <div className="rb-me__row" role="group" aria-label="రంగు">
        <span>రంగు</span>
        <span className="rb-me__seg">
          <button type="button" aria-pressed={now.theme !== "dark"} onClick={() => change({ theme: "light" })}>
            <SunIcon size={18} aria-hidden="true" /> వెలుగు
          </button>
          <button type="button" aria-pressed={now.theme === "dark"} onClick={() => change({ theme: "dark" })}>
            <MoonIcon size={18} aria-hidden="true" /> చీకటి
          </button>
        </span>
      </div>

      <div className="rb-me__row" role="group" aria-label="ముంగిలి రూపం">
        <span>ముంగిలి</span>
        <span className="rb-me__seg">
          <button type="button" aria-pressed={now.style !== "classic"} onClick={() => change({ style: "chat" })}>
            అడిగే పెట్టె
          </button>
          <button type="button" aria-pressed={now.style === "classic"} onClick={() => change({ style: "classic" })}>
            మాలల పలకలు
          </button>
        </span>
      </div>

      <div className="rb-me__actions">
        <button type="button" className="rb-me__btn is-main" onClick={() => void save()} disabled={busy}>
          <CheckIcon size={18} aria-hidden="true" /> {busy ? "దాస్తోంది…" : "నా ఖాతాలో దాచు"}
        </button>
        {saved && Object.keys(saved).length > 0 && (
          <button type="button" className="rb-me__btn" onClick={() => change(saved)}>
            దాచినవి వాడు
          </button>
        )}
      </div>
      {saved && Object.keys(saved).length > 0 && (
        <p className="rb-me__hint">
          ఖాతాలో ఉన్నవి: {fontLabel(saved.font)} · {Math.round((saved.size ?? 1) * 100)}% · {saved.theme === "dark" ? "చీకటి" : "వెలుగు"}
        </p>
      )}
      {msg && (
        <p className={`rb-me__msg${msg.bad ? " is-bad" : ""}`} role={msg.bad ? "alert" : "status"}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

/* ── 3. పదం కోసం బొమ్మ పంపండి ── */
function PictureCard() {
  const input = useRef<HTMLInputElement>(null);
  const [word, setWord] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent[]>([]);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/main?endpoint=user_pictures", { credentials: "same-origin", cache: "no-store" });
      if (r.ok) setSent(((await r.json()) as { pictures?: Sent[] }).pictures ?? []);
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const pick = async (file?: File) => {
    if (!file) return;
    setMsg(null);
    try {
      setPreview(await shrinkImage(file, 512));
    } catch (e) {
      setMsg({ text: (e as Error).message, bad: true });
    }
  };
  const telugu = /^[ఀ-౿‌‍ ]{1,40}$/.test(word.trim());
  const send = async () => {
    if (!preview || !telugu) return;
    setBusy(true);
    const r = await postJSON("user_picture", { word: word.trim(), image: preview });
    setBusy(false);
    if (r.ok) {
      setMsg({ text: `"${word.trim()}" బొమ్మ పంపాం. admin చూసి ఆమోదిస్తే site లో వస్తుంది.` });
      setWord("");
      setPreview(null);
      void load();
    } else setMsg({ text: r.error!, bad: true });
  };
  const remove = async (id: number) => {
    const r = await postJSON("user_picture_delete", { id });
    if (r.ok) void load();
  };

  return (
    <section className="rb-me__card" aria-labelledby="me-pic">
      <h2 id="me-pic" className="rb-me__h">
        <SendIcon size={22} aria-hidden="true" /> పదం కోసం బొమ్మ పంపండి
      </h2>
      <p className="rb-me__hint">మీరు గీసిన / తీసిన బొమ్మ మాత్రమే పంపండి. admin ఆమోదిస్తే &quot;బొమ్మలతో తెలుగు&quot; గ్యాలరీలో వస్తుంది.</p>
      <label className="rb-me__field">
        <span>పదం (తెలుగులో)</span>
        <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="ఉదా: ఆవు" maxLength={40} lang="te" inputMode="text" aria-invalid={word.length > 0 && !telugu} />
      </label>
      {word.length > 0 && !telugu && <p className="rb-me__msg is-bad">తెలుగు అక్షరాలు మాత్రమే.</p>}
      <div className="rb-me__pic-row">
        <button type="button" className="rb-me__pick" onClick={() => input.current?.click()} aria-label={preview ? "వేరే బొమ్మ ఎంచుకోండి" : "బొమ్మ ఎంచుకోండి"}>
          {preview ? <img src={preview} alt="పంపబోయే బొమ్మ" /> : (
            <>
              <UploadIcon size={28} aria-hidden="true" />
              <span>బొమ్మ ఎంచుకోండి</span>
            </>
          )}
        </button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
        <button type="button" className="rb-me__btn is-main" onClick={() => void send()} disabled={busy || !preview || !telugu}>
          <SendIcon size={18} aria-hidden="true" /> {busy ? "పంపుతోంది…" : "పంపండి"}
        </button>
      </div>
      {msg && (
        <p className={`rb-me__msg${msg.bad ? " is-bad" : ""}`} role={msg.bad ? "alert" : "status"}>
          {msg.text}
        </p>
      )}
      {sent.length > 0 && (
        <>
          <h3 className="rb-me__h3">నేను పంపినవి ({sent.length})</h3>
          <ul className="rb-me__sent">
            {sent.map((p) => (
              <li key={p.id}>
                <img src={`/api/main?endpoint=user_picture_image&id=${p.id}`} alt="" loading="lazy" width={56} height={56} />
                <span className="rb-me__sent-word">{p.word}</span>
                <span className={`rb-me__chip is-${p.status}`}>
                  {p.status === "pending" ? <ClockIcon size={14} aria-hidden="true" /> : p.status === "approved" ? <CheckIcon size={14} aria-hidden="true" /> : null}
                  {STATUS_TE[p.status]}
                </span>
                {p.status !== "approved" && (
                  <button type="button" className="rb-me__icon" aria-label={`${p.word} తీసేయి`} onClick={() => void remove(p.id)}>
                    <DeleteIcon size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* ── 4. నా రచనలు (వ్యాసం, కథ, కవిత) — పంపడం పుస్తకమాలలో ── */
function WritingsCard() {
  return (
    <section className="rb-me__card" aria-labelledby="me-writ">
      <h2 id="me-writ" className="rb-me__h">
        <PenIcon size={22} aria-hidden="true" /> నా రచనలు
      </h2>
      <p className="rb-me__hint">వ్యాసం, కథ, కవిత, పుస్తకం (PDF కూడా) పంపండి. admin ఆమోదించాక పుస్తకమాల &quot;మీ రచనలు&quot; లో అందరూ చదవవచ్చు, వినవచ్చు.</p>
      <Link href="/pustakamala?tab=pampandi" className="rb-me__btn is-main">
        <SendIcon size={18} aria-hidden="true" /> రచన పంపండి
      </Link>
      <MyWritings />
    </section>
  );
}

/* ── 5. నా ఖాతా ── */
function AccountCard() {
  const { signOut, deleteAccount } = useUser();
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="rb-me__card" aria-labelledby="me-acc">
      <h2 id="me-acc" className="rb-me__h">
        <ShieldCheckIcon size={22} aria-hidden="true" /> నా ఖాతా
      </h2>
      <p className="rb-me__hint">
        Google నుంచి పేరు, email మాత్రమే. <Link href="/privacy">గోప్యతా విధానం</Link>
      </p>
      <div className="rb-me__actions">
        <button type="button" className="rb-me__btn" onClick={() => void signOut()}>
          <LogoutIcon size={18} aria-hidden="true" /> బయటకు వెళ్ళండి
        </button>
        {!confirm ? (
          <button type="button" className="rb-me__btn is-quiet" onClick={() => setConfirm(true)}>
            <DeleteIcon size={18} aria-hidden="true" /> నా ఖాతా తొలగించు
          </button>
        ) : (
          <span className="rb-me__confirm" role="group" aria-label="ఖాతా తొలగింపు">
            ఫోటో, settings, పంపిన బొమ్మలు, రచనలు అన్నీ తొలగుతాయి.
            <button type="button" className="rb-me__btn is-danger" onClick={() => void deleteAccount()}>
              అవును, తొలగించు
            </button>
            <button type="button" className="rb-me__btn is-quiet" onClick={() => setConfirm(false)}>
              వద్దు
            </button>
          </span>
        )}
      </div>
    </section>
  );
}

export default function MyPage() {
  const { ready, enabled, user } = useUser();
  const [href, setHref] = useState("/api/auth/google/start?next=%2Fnaa-peji");
  useEffect(() => setHref(signInHref("/naa-peji")), []);

  if (!ready)
    return (
      <div className="rb-container rb-me">
        <p className="rb-me__hint" role="status">తెరుస్తోంది…</p>
      </div>
    );

  if (!user)
    return (
      <div className="rb-container rb-me">
        <section className="rb-me__card rb-me__welcome">
          <span className="rb-me__photo is-big" aria-hidden="true">
            <PersonIcon size={40} />
          </span>
          <h1 className="rb-me__title">నా పేజీ</h1>
          <p>ప్రవేశిస్తే: మీ ఫోటో, మీకు నచ్చిన ఫాంట్ / పరిమాణం / రంగు ఏ పరికరంలోనైనా, పదాలకు మీ బొమ్మలు, మీ రచనలు పంపడం; ఆటల నక్షత్రాలు, నా చదువు ఫోన్ మారినా పోవు.</p>
          <a href={href} className="rb-user__signin">
            <LoginIcon size={18} aria-hidden="true" /> Google తో ప్రవేశించండి
          </a>
          {!enabled && <p className="rb-me__hint">Google ప్రవేశం ఇంకా ఏర్పాటు కాలేదు.</p>}
          <p className="rb-me__hint">ఐచ్ఛికం — ప్రవేశించకుండానే అన్నీ చదవవచ్చు, వినవచ్చు.</p>
        </section>
      </div>
    );

  const first = user.first_name || user.name.split(" ")[0] || user.name;
  const initial = Array.from(first.trim())[0]?.toUpperCase() || "?";
  return (
    <div className="rb-container rb-me">
      <header className="rb-me__hero">
        <span className="rb-me__photo is-big" aria-hidden="true">
          {user.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : <span>{initial}</span>}
        </span>
        <div>
          <h1 className="rb-me__title">నమస్కారం, {first}!</h1>
          <p className="rb-me__sub">
            {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.name} · {user.email}
          </p>
          <p className="rb-me__sub">
            {user.logins} సార్లు ప్రవేశించారు{user.since ? ` · ${dateTe(user.since)} నుంచి` : ""}
          </p>
        </div>
      </header>
      <div className="rb-me__grid">
        <PhotoCard picture={user.has_photo ? user.picture : ""} hasPhoto={user.has_photo} initial={initial} />
        <SettingsCard saved={user.settings} />
        <PictureCard />
        <WritingsCard />
        <AccountCard />
      </div>
    </div>
  );
}

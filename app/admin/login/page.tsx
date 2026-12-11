"use client";

/* Admin ప్రవేశం — సరళంగా: ఒకే పెట్టె, పెద్ద అక్షరాలు, password చూపు బటన్ పెట్టె లోపలే.
   Google ఏర్పాటు అయితే (GOOGLE_CLIENT_ID) "Google తో ప్రవేశించండి" కూడా —
   ADMIN_GOOGLE_EMAILS లో ఉన్న Gmail కు మాత్రమే dashboard తెరుచుకుంటుంది. */

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, CircularProgress } from "@yuktishaalaa/yuktai/ui";
import { EyeIcon, EyeOffIcon, LockIcon, LoginIcon, ShieldCheckIcon, ChevronLeftIcon } from "@yuktishaalaa/yuktai/icons";
import { useUser } from "@/lib/useUser";

const HINTS: Record<number, string> = {
  429: "చాలా సార్లు తప్పు password. 15 నిమిషాలు ఆగి మళ్ళీ ప్రయత్నించండి.",
  401: "Password మర్చిపోతే: Vercel → Settings → Environment Variables లో ADMIN_INITIAL_PASSWORD (14+ అక్షరాలు) మార్చి redeploy చేసి, ఆ కొత్త password తో రండి.",
  403: "సైట్ address నుంచే తెరవండి (వేరే tab / preview link కాదు).",
  503: "Database ఏర్పాటు కాలేదు: Vercel లో NEON_DATABASE_URL చూడండి.",
};

export default function AdminLoginPage() {
  const router = useRouter();
  const { enabled: googleOn, user, signInHref } = useUser();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setHint("");
    setBusy(true);
    try {
      const response = await fetch("/api/main?endpoint=admin_login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim().toLowerCase(), password, remember }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Sign in failed.");
        setHint(HINTS[response.status] ?? "");
        return;
      }
      router.replace("/admin");
    } catch {
      setError("సర్వర్ అందుబాటులో లేదు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="rb-alogin">
      <section className="rb-alogin__card" aria-labelledby="alogin-h">
        <span className="rb-alogin__mark" aria-hidden="true">
          <LockIcon size={26} />
        </span>
        <h1 id="alogin-h" className="rb-alogin__title">Admin ప్రవేశం</h1>
        <p className="rb-alogin__lead">రత్నాలబాల సైట్ కార్యకలాపాలు చూడడానికి (పాఠకులకు ప్రవేశం అక్కర్లేదు)</p>

        {error && (
          <Alert severity="error" role="alert" className="rb-alogin__alert">
            <b>{error}</b>
            {hint && <span className="rb-alogin__hint">{hint}</span>}
          </Alert>
        )}

        {googleOn && (
          <>
            {user && (
              <p className="rb-alogin__info" role="status">
                మీరు <b>{user.email}</b> తో ప్రవేశించారు, కానీ ఈ email కి admin అనుమతి లేదు. Vercel → Environment Variables లో <b>ADMIN_GOOGLE_EMAILS</b> = మీ Gmail పెట్టి redeploy చేయండి; లేదా కింద password తో రండి.
              </p>
            )}
            <a href={signInHref("/admin")} className="rb-alogin__google">
              <LoginIcon size={20} aria-hidden="true" /> Google తో ప్రవేశించండి
            </a>
            <p className="rb-alogin__or" aria-hidden="true">
              <span>లేదా</span>
            </p>
          </>
        )}

        <form onSubmit={submit} className="rb-alogin__form" noValidate>
          <label className="rb-alogin__field">
            <span>వాడుకరి పేరు (Username)</span>
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="rb-alogin__field">
            <span>Password</span>
            <span className="rb-alogin__pw">
              <input
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={(e) => setCaps(e.getModifierState?.("CapsLock") ?? false)}
                aria-describedby={caps ? "alogin-caps" : undefined}
                required
              />
              <button type="button" className="rb-alogin__eye" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Password దాచు" : "Password చూపించు"}>
                {show ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </span>
          </label>
          {caps && (
            <p id="alogin-caps" className="rb-alogin__caps">
              Caps Lock ఆన్‌లో ఉంది
            </p>
          )}
          <label className="rb-alogin__remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>ఈ పరికరంలో 30 రోజులు గుర్తుంచు (మీ సొంత ఫోన్ / కంప్యూటర్ అయితే మాత్రమే)</span>
          </label>
          <button type="submit" className="rb-alogin__submit" disabled={busy || !password || !username.trim()}>
            {busy ? <CircularProgress size={22} color="inherit" /> : "లోపలికి వెళ్ళండి"}
          </button>
        </form>

        <p className="rb-alogin__fine">
          <ShieldCheckIcon size={16} aria-hidden="true" /> 5 సార్లు తప్పు password అయితే 15 నిమిషాలు ఆగుతుంది. "గుర్తుంచు" లేకపోతే ప్రవేశం 8 గంటలు. Google తో అయితే 30 రోజులు.
        </p>
        <Link href="/" className="rb-alogin__back">
          <ChevronLeftIcon size={18} aria-hidden="true" /> సైట్‌కు తిరిగి
        </Link>
      </section>
    </main>
  );
}

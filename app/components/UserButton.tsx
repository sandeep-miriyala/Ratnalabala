"use client";

/* Google తో ప్రవేశం — ఐచ్ఛికం. ప్రవేశం లేకుండానే అన్నీ పనిచేస్తాయి.
   variant="icon": పై పట్టీలో చిన్న బటన్ (desktop).  variant="row": మెనూ (drawer) లో ఒక వరుస.
   GOOGLE_CLIENT_ID సర్వర్‌లో లేకపోతే ఏమీ చూపించదు.
   "ప్రవేశం" నొక్కితే నేరుగా Google కి కాదు — ముందు SignInChoice పాప్‌ఓవర్‌లో
   "సాధారణ వినియోగదారు" (Google) vs "Admin" (/admin/login) అని అడుగుతుంది (2026-12,
   admin login పేజీ ఎక్కడి నుంచీ కనిపించట్లేదన్న ఫీడ్‌బ్యాక్ మేరకు). */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Popover, Tooltip } from "@yuktishaalaa/yuktai/ui";
import { LoginIcon, LogoutIcon, ShieldCheckIcon, DeleteIcon, PersonIcon } from "@yuktishaalaa/yuktai/icons";
import { useUser, takeLoginResult } from "@/lib/useUser";

const RESULT_TEXT = {
  ok: "స్వాగతం! మీ ఫోటో, settings, బొమ్మల కోసం పైన మీ పేరు గుర్తు → నా పేజీ.",
  failed: "ప్రవేశం కాలేదు. మళ్ళీ ప్రయత్నించండి.",
  expired: "ప్రవేశం సమయం మించింది. మళ్ళీ నొక్కండి.",
  off: "Google ప్రవేశం ఇంకా ఏర్పాటు కాలేదు.",
  start: "ప్రవేశించడానికి పైన వ్యక్తి గుర్తు (ఫోన్‌లో: మెనూ) → \"Google తో ప్రవేశించండి\" నొక్కండి.",
  cancelled: "ప్రవేశం రద్దు చేశారు. లాగిన్ లేకుండానే అన్నీ వాడవచ్చు.",
} as const;

/* ప్రవేశించని వారు "ప్రవేశం" నొక్కితే నేరుగా Google కి కాకుండా, ముందుగా
   "సాధారణ వినియోగదారా, Admin నా?" అని అడుగుతుంది — admin login పేజీ ఇక్కడ్నుంచి
   కనిపించట్లేదన్న ఫీడ్‌బ్యాక్ మేరకు (2026-12). Admin ఎంపిక /admin/login కు తీసుకెళుతుంది. */
function SignInChoice({ href, onClose }: { href: string; onClose: () => void }) {
  return (
    <div className="rb-user__panel rb-user__choice">
      <p className="rb-user__title">ఎలా ప్రవేశించాలి?</p>
      <a href={href} className="rb-user__action is-main" onClick={onClose}>
        <PersonIcon size={18} aria-hidden="true" /> సాధారణ వినియోగదారు — Google తో ప్రవేశం
      </a>
      <Link href="/admin/login" className="rb-user__action" onClick={onClose}>
        <ShieldCheckIcon size={18} aria-hidden="true" /> Admin ప్రవేశం
      </Link>
      <p className="rb-user__fine">పాఠకులకు ఐచ్ఛికం; Admin సైట్ నిర్వహణ కోసం మాత్రమే.</p>
    </div>
  );
}

function initial(name: string) {
  return Array.from(name.trim())[0]?.toUpperCase() || "?";
}

/** ఫోటో ఉంటే ఫోటో, లేకపోతే పేరు మొదటి అక్షరం */
function Avatar({ user, big = false }: { user: { name: string; first_name?: string; picture?: string }; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  const cls = `rb-user__avatar${big ? " is-big" : ""}`;
  if (user.picture && !broken)
    return (
      <span className={cls} aria-hidden="true">
        <img src={user.picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      </span>
    );
  return (
    <span className={cls} aria-hidden="true">
      {initial(user.first_name || user.name)}
    </span>
  );
}

function Panel({ onDone }: { onDone: () => void }) {
  const { user, signInHref, signOut, deleteAccount } = useUser();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!user)
    return (
      <div className="rb-user__panel">
        <p className="rb-user__title">రత్నాలబాలలో ప్రవేశం</p>
        <p className="rb-user__text">
          <b>ఐచ్ఛికం</b> — ప్రవేశించకుండానే అన్నీ చదవవచ్చు, వినవచ్చు.
        </p>
        <a href={signInHref()} className="rb-user__google">
          <LoginIcon size={20} aria-hidden="true" /> Google తో ప్రవేశించండి
        </a>
        <p className="rb-user__fine">
          <ShieldCheckIcon size={16} aria-hidden="true" /> Google నుంచి మీ పేరు, email మాత్రమే. password మాకు రాదు. ఎప్పుడైనా ఖాతా పూర్తిగా తొలగించవచ్చు.
        </p>
      </div>
    );

  return (
    <div className="rb-user__panel">
      <div className="rb-user__who">
        <Avatar user={user} big />
        <span>
          <b>{user.name}</b>
          <span className="rb-user__email">{user.email}</span>
        </span>
      </div>
      <Link href="/naa-peji" className="rb-user__action is-main" onClick={onDone}>
        <PersonIcon size={18} aria-hidden="true" /> నా పేజీ — ఫోటో, settings, బొమ్మలు
      </Link>
      <button
        type="button"
        className="rb-user__action"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await signOut();
          setBusy(false);
          onDone();
        }}
      >
        <LogoutIcon size={18} aria-hidden="true" /> బయటకు వెళ్ళండి
      </button>
      {!confirmDelete ? (
        <button type="button" className="rb-user__action is-quiet" onClick={() => setConfirmDelete(true)}>
          <DeleteIcon size={18} aria-hidden="true" /> నా ఖాతా తొలగించు
        </button>
      ) : (
        <div className="rb-user__confirm" role="group" aria-label="ఖాతా తొలగింపు">
          <p>మీ పేరు, email, ప్రవేశాల చరిత్ర అన్నీ తొలగిపోతాయి. సరేనా?</p>
          <button
            type="button"
            className="rb-user__action is-danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await deleteAccount();
              setBusy(false);
              onDone();
            }}
          >
            అవును, తొలగించు
          </button>
          <button type="button" className="rb-user__action is-quiet" onClick={() => setConfirmDelete(false)}>
            వద్దు
          </button>
        </div>
      )}
    </div>
  );
}


/** Google నుంచి తిరిగి వచ్చాక ఒక్క మాట (?login=…). Navbar లో ఒక్కసారే పెట్టాలి. */
export function LoginResultNote() {
  const [note, setNote] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    const r = takeLoginResult();
    if (!r) return;
    setBad(r === "failed" || r === "expired");
    setNote(RESULT_TEXT[r]);
    const t = window.setTimeout(() => setNote(null), 6000);
    return () => window.clearTimeout(t);
  }, []);
  return note ? (
    <p className={`rb-user__note${bad ? " is-bad" : ""}`} role="status">
      {note}
    </p>
  ) : null;
}

/**
 * variant:
 *   "bar"     — పై మెనూ పట్టీలో పూర్తి బటన్: "ప్రవేశించండి" (నొక్కితే సాధారణ/Admin ఎంపిక)
 *   "compact" — ఇరుకైన desktop పట్టీ: "ప్రవేశం"
 *   "mini"    — ఫోన్ పై పట్టీ: "ప్రవేశం" అనే చిన్న బటన్
 *   "row"     — ☰ మెనూ (drawer) లో ఒక వరుస
 * ప్రవేశించాక అన్నిటిలో: పేరు మొదటి అక్షరం → నొక్కితే బయటకు / ఖాతా తొలగింపు.
 */
export default function UserButton({ variant = "bar" }: { variant?: "bar" | "compact" | "mini" | "row" }) {
  const { user, signInHref } = useUser();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [choiceAnchor, setChoiceAnchor] = useState<HTMLElement | null>(null);
  const [href, setHref] = useState("/api/auth/google/start");

  // ఈ పేజీకే తిరిగి రావడానికి (browser లో మాత్రమే తెలుస్తుంది)
  useEffect(() => setHref(signInHref()), [signInHref]);

  // జవాబు రాకముందే (server లోనూ) "ప్రవేశం" బటన్ కనిపించాలి — ఎవరూ వెతుక్కోకూడదు.
  // ప్రవేశించిన వారికి జవాబు రాగానే బటన్ బదులు వారి ఫోటో / అక్షరం వస్తుంది.

  const open = (e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget);
  const openChoice = (e: React.MouseEvent<HTMLElement>) => setChoiceAnchor(e.currentTarget);
  const tip = "ఐచ్ఛికం: Google నుంచి పేరు, email మాత్రమే. ప్రవేశించకుండానే అన్నీ వాడవచ్చు.";

  /* ప్రవేశించని వారికి: "ప్రవేశం" నొక్కితే ముందు ఎంపిక (సాధారణ వినియోగదారు / Admin) — నేరుగా Google కి కాదు */
  if (!user) {
    if (variant === "row")
      return (
        <>
          <button type="button" className="rb-user__row" onClick={openChoice} aria-haspopup="dialog" aria-expanded={!!choiceAnchor}>
            <LoginIcon size={20} aria-hidden="true" />
            <span>ప్రవేశించండి</span>
            <span className="rb-user__opt">ఐచ్ఛికం</span>
          </button>
          <Popover
            open={!!choiceAnchor}
            anchorEl={choiceAnchor}
            onClose={() => setChoiceAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
            transformOrigin={{ vertical: "top", horizontal: "left" }}
            slotProps={{ paper: { className: "rb-user__pop" } }}
          >
            <SignInChoice href={href} onClose={() => setChoiceAnchor(null)} />
          </Popover>
        </>
      );
    return (
      <>
        <Tooltip title={tip}>
          <button type="button" className={`rb-user__signin${variant === "bar" ? "" : " is-compact"}`} onClick={openChoice} aria-haspopup="dialog" aria-expanded={!!choiceAnchor}>
            <LoginIcon size={18} aria-hidden="true" />
            {variant === "mini" ? "ప్రవేశం" : variant === "compact" ? "ప్రవేశం" : "ప్రవేశించండి"}
          </button>
        </Tooltip>
        <Popover
          open={!!choiceAnchor}
          anchorEl={choiceAnchor}
          onClose={() => setChoiceAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ paper: { className: "rb-user__pop" } }}
        >
          <SignInChoice href={href} onClose={() => setChoiceAnchor(null)} />
        </Popover>
      </>
    );
  }

  const label = `${user.name} — ఖాతా`;
  return (
    <>
      {variant === "row" ? (
        <button type="button" className="rb-user__row" onClick={open} aria-haspopup="dialog" aria-expanded={!!anchor}>
          <Avatar user={user} />
          <span>{user.name}</span>
        </button>
      ) : (
        <Tooltip title={label}>
          <button type="button" className="rb-user__btn" onClick={open} aria-label={label} aria-haspopup="dialog" aria-expanded={!!anchor}>
            <Avatar user={user} />
          </button>
        </Tooltip>
      )}
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { className: "rb-user__pop" } }}
      >
        <Panel onDone={() => setAnchor(null)} />
      </Popover>
    </>
  );
}

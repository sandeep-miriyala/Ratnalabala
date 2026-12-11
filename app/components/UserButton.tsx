"use client";

/* Google తో ప్రవేశం — ఐచ్ఛికం. ప్రవేశం లేకుండానే అన్నీ పనిచేస్తాయి.
   variant="icon": పై పట్టీలో చిన్న బటన్ (desktop).  variant="row": మెనూ (drawer) లో ఒక వరుస.
   GOOGLE_CLIENT_ID సర్వర్‌లో లేకపోతే ఏమీ చూపించదు. */

import { useEffect, useState } from "react";
import { Popover, Tooltip } from "@yuktishaalaa/yuktai/ui";
import { LoginIcon, LogoutIcon, PersonIcon, ShieldCheckIcon, DeleteIcon } from "@yuktishaalaa/yuktai/icons";
import { useUser, takeLoginResult } from "@/lib/useUser";

const RESULT_TEXT = {
  ok: "స్వాగతం! మీరు Google తో ప్రవేశించారు.",
  failed: "ప్రవేశం కాలేదు. మళ్ళీ ప్రయత్నించండి.",
  expired: "ప్రవేశం సమయం మించింది. మళ్ళీ నొక్కండి.",
  off: "Google ప్రవేశం ఇంకా ఏర్పాటు కాలేదు.",
} as const;

function initial(name: string) {
  return Array.from(name.trim())[0]?.toUpperCase() || "?";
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
        <span className="rb-user__avatar is-big" aria-hidden="true">{initial(user.name)}</span>
        <span>
          <b>{user.name}</b>
          <span className="rb-user__email">{user.email}</span>
        </span>
      </div>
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
    setBad(r !== "ok");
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

export default function UserButton({ variant = "icon" }: { variant?: "icon" | "row" }) {
  const { ready, enabled, user } = useUser();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!ready || !enabled) return null;

  const label = user ? `${user.name} — ఖాతా` : "ప్రవేశించండి (ఐచ్ఛికం)";
  const open = (e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget);

  return (
    <>
      {variant === "row" ? (
        <button type="button" className="rb-user__row" onClick={open} aria-haspopup="dialog" aria-expanded={!!anchor}>
          {user ? <span className="rb-user__avatar" aria-hidden="true">{initial(user.name)}</span> : <PersonIcon size={20} aria-hidden="true" />}
          <span>{user ? user.name : "Google తో ప్రవేశించండి"}</span>
          {!user && <span className="rb-user__opt">ఐచ్ఛికం</span>}
        </button>
      ) : (
        <Tooltip title={label}>
          <button type="button" className="rb-user__btn" onClick={open} aria-label={label} aria-haspopup="dialog" aria-expanded={!!anchor}>
            {user ? <span className="rb-user__avatar" aria-hidden="true">{initial(user.name)}</span> : <PersonIcon size={20} aria-hidden="true" />}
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

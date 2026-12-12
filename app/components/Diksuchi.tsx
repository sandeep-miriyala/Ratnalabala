"use client";

/* ═══════════════════════════════════════════════════════════════
   దిక్సూచి — పేరు పట్టీలో గడియారం పక్కన (అన్ని పేజీల్లో, home page తో సహా)

   • ఫోన్ తిప్పితే వృత్తం తిరుగుతుంది; 8 దిక్కులు తెలుగులో, దిక్పాలకులతో
   • ఈ రోజు సూర్యోదయ దిక్కు గుర్తు (పంచాంగం ఊరి అక్షాంశం ప్రకారం)
   • తూర్పు వైపు తిరిగితే ఆకుపచ్చ + చిన్న కంపనం (పూజ / సంధ్యావందనం కోసం)
   • "వినండి": దిక్కు తెలుగులో; "WhatsApp లో పంపండి": గడియారం + దిక్కు బొమ్మ
   • iPhone: "దిక్సూచి ప్రారంభించండి" నొక్కాకే అనుమతి అడుగుతుంది (Apple నియమం)
   • Laptop / sensor లేని ఫోన్: సందేశం మాత్రమే. అంతా ఫోన్‌లోనే — ఏదీ పంపం.
   • Styles: globals.css "rb-diks-*"
   ═══════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Dialog, DialogContent, DialogTitle, IconButton } from "@yuktishaalaa/yuktai/ui";
import { ExploreIcon, ShareIcon, SpeakerIcon, SunriseIcon, InfoIcon, SwapIcon } from "@yuktishaalaa/yuktai/icons";
import { CloseRounded as CloseRoundedIcon } from "@/lib/yuktai-icons";
import { DIKKULU, angleDiff, dikOf, norm, smooth, startHeading, sunriseAzimuth } from "@/lib/diksuchi";
import { todayPanchang } from "@/lib/panchangam/todayCached";
import { savedLocation } from "@/lib/tithulu/tithulu";
import { defaultPlace } from "@/lib/panchangam/places";
import { toTeluguDigits } from "@/lib/teluguDigits";
import { useTeDigits } from "@/lib/useDigits";
import { say } from "@/lib/speakTelugu";
import { BODY_FAMILY, loadPosterFont, posterFamily, sharePoster } from "@/lib/today";
import { POSTER_FONTS } from "@/lib/posterFonts";

const SITE = "https://ratnalabala.vercel.app";

function dayPart(h: number) {
  if (h < 4) return "రాత్రి";
  if (h < 12) return "ఉదయం";
  if (h < 16) return "మధ్యాహ్నం";
  if (h < 19) return "సాయంత్రం";
  return "రాత్రి";
}


/** తిరిగే దిక్సూచి వృత్తం: పై త్రికోణం = ఫోన్ పై భాగం చూపే దిక్కు */
function Rose({ heading, sunAz, east }: { heading: number | null; sunAz: number | null; east: boolean }) {
  const rot = heading == null ? 0 : -heading;
  // అక్షరాలు ఎప్పుడూ నిటారుగా (వృత్తం తిరిగినా చదవగలిగేలా)
  return (
    <svg viewBox="-130 -130 260 260" className={`rb-diks__rose${east ? " is-east" : ""}`} role="img" aria-label={heading == null ? "దిక్సూచి" : `దిక్సూచి: ${dikOf(heading).name} వైపు`}>
      <circle r="124" className="rb-diks__rim" />
      <g style={{ transform: `rotate(${rot}deg)`, transition: "transform .12s linear" }}>
        <circle r="112" className="rb-diks__dial" />
        {Array.from({ length: 72 }, (_, i) => (
          <line key={i} y1={-112} y2={i % 9 === 0 ? -98 : -105} className="rb-diks__tick" transform={`rotate(${i * 5})`} />
        ))}
        {DIKKULU.map((d) => {
          const main = d.deg % 90 === 0;
          const a = (d.deg * Math.PI) / 180;
          const r = main ? 76 : 80;
          return (
            <text
              key={d.name}
              x={Math.sin(a) * r}
              y={-Math.cos(a) * r}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${-rot} ${Math.sin(a) * r} ${-Math.cos(a) * r})`}
              className={`rb-diks__lbl${main ? " is-main" : ""}${d.deg === 0 ? " is-north" : ""}`}
            >
              {main ? d.name : d.short}
            </text>
          );
        })}
        {sunAz != null && (
          <g transform={`rotate(${sunAz})`}>
            <circle cy={-100} r={9} className="rb-diks__sun" />
          </g>
        )}
        <path d="M0,-44 L10,0 L0,44 L-10,0 Z" className="rb-diks__needle-s" />
        <path d="M0,-44 L10,0 L-10,0 Z" className="rb-diks__needle-n" />
      </g>
      <path d="M0,-128 L-11,-108 L11,-108 Z" className="rb-diks__mark" />
      <circle r="6" className="rb-diks__pin" />
    </svg>
  );
}

/** WhatsApp కోసం చిత్రం: గడియారం + దిక్కు + వృత్తం (1080×1350) */
async function shareImage(opts: { time: string; part: string; dayLine: string; heading: number | null; sunLine: string; city: string; te: boolean }): Promise<Blob | null> {
  const font = POSTER_FONTS.find((f) => f.value === "Ramabhadra") ?? POSTER_FONTS[0];
  await loadPosterFont(font);
  const HEAD = posterFamily();
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d");
  if (!x) return null;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#173D6E");
  g.addColorStop(1, "#0F2340");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const center = (t: string, y: number, f: string, col: string) => {
    x.font = f;
    x.fillStyle = col;
    x.textAlign = "center";
    x.textBaseline = "top";
    x.fillText(t, W / 2, y);
  };
  center("రత్నాలబాల · గడియారం · దిక్సూచి", 60, `700 44px ${HEAD}`, "#FFD66B");
  center(`${opts.time} ${opts.part}`, 140, `700 120px ${HEAD}`, "#ffffff");
  center(opts.dayLine, 300, `400 44px ${BODY_FAMILY}`, "#E8EEF7");

  // వృత్తం
  const cx = W / 2;
  const cy = 740;
  const R = 280;
  x.save();
  x.translate(cx, cy);
  x.beginPath();
  x.arc(0, 0, R + 14, 0, Math.PI * 2);
  x.fillStyle = "#F2C14E";
  x.fill();
  x.beginPath();
  x.arc(0, 0, R, 0, Math.PI * 2);
  x.fillStyle = "#FFF9EC";
  x.fill();
  x.rotate(((opts.heading == null ? 0 : -opts.heading) * Math.PI) / 180);
  for (let i = 0; i < 72; i++) {
    x.save();
    x.rotate((i * 5 * Math.PI) / 180);
    x.strokeStyle = "#8a6d3b";
    x.lineWidth = i % 9 === 0 ? 5 : 2;
    x.beginPath();
    x.moveTo(0, -R + 4);
    x.lineTo(0, -R + (i % 9 === 0 ? 38 : 20));
    x.stroke();
    x.restore();
  }
  for (const d of DIKKULU) {
    const main = d.deg % 90 === 0;
    x.save();
    x.rotate((d.deg * Math.PI) / 180);
    x.translate(0, -R + (main ? 90 : 80));
    x.rotate(((-d.deg + (opts.heading ?? 0)) * Math.PI) / 180); // నిటారుగా
    x.font = `700 ${main ? 54 : 42}px ${HEAD}`;
    x.fillStyle = d.deg === 0 ? "#B3261E" : "#173D6E";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(main ? d.name : d.short, 0, 0);
    x.restore();
  }
  // ముల్లు
  x.fillStyle = "#B3261E";
  x.beginPath();
  x.moveTo(0, -130);
  x.lineTo(28, 0);
  x.lineTo(-28, 0);
  x.closePath();
  x.fill();
  x.fillStyle = "#94A3B8";
  x.beginPath();
  x.moveTo(0, 130);
  x.lineTo(28, 0);
  x.lineTo(-28, 0);
  x.closePath();
  x.fill();
  x.restore();
  // పై గుర్తు (ఫోన్ చూపే దిక్కు)
  x.fillStyle = "#FFD66B";
  x.beginPath();
  x.moveTo(cx, cy - R - 40);
  x.lineTo(cx - 30, cy - R - 90);
  x.lineTo(cx + 30, cy - R - 90);
  x.closePath();
  x.fill();

  const facing = opts.heading == null ? "దిక్సూచి" : `${dikOf(opts.heading).name} వైపు · ${opts.te ? toTeluguDigits(String(Math.round(opts.heading))) : Math.round(opts.heading)}°`;
  center(facing, 1070, `700 68px ${HEAD}`, "#FFD66B");
  if (opts.heading != null) center(`దిక్పాలకుడు: ${dikOf(opts.heading).lord}`, 1150, `400 40px ${BODY_FAMILY}`, "#E8EEF7");
  center(opts.sunLine, 1205, `400 36px ${BODY_FAMILY}`, "#E8EEF7");
  center("ratnalabala.vercel.app", 1275, `400 32px ${BODY_FAMILY}`, "#C9D6EA");
  return new Promise((res) => c.toBlob((b) => res(b), "image/png"));
}

export default function Diksuchi() {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [spokenDik, setSpokenDik] = useState("");
  const stopRef = useRef<() => void>(() => {});
  const lastRef = useRef<number | null>(null);
  const wasEast = useRef(false);
  const [te, flipDigits] = useTeDigits();

  // గడియారం: dialog తెరిచి ఉన్నప్పుడు మాత్రమే సెకనుకొకసారి
  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const stop = useCallback(() => {
    stopRef.current();
    stopRef.current = () => {};
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = async () => {
    setErr("");
    setMsg("");
    stop();
    lastRef.current = null;
    stopRef.current = await startHeading(
      (deg) => {
        const s = smooth(lastRef.current, deg);
        lastRef.current = s;
        setHeading(s);
      },
      (m) => setErr(m),
    );
  };

  const close = () => {
    stop();
    setHeading(null);
    setOpen(false);
  };

  // తూర్పు వైపు తిరిగినప్పుడు ఒక్కసారి కంపనం
  const east = heading != null && Math.abs(angleDiff(heading, 90)) <= 10;
  useEffect(() => {
    if (east && !wasEast.current) {
      try {
        navigator.vibrate?.(60);
      } catch {
        /* కొన్ని browsers లో లేదు */
      }
    }
    wasEast.current = east;
  }, [east]);

  // దిక్కు పేరు మారినప్పుడు మాత్రమే screen reader కి చెప్పాలి (ప్రతి డిగ్రీకి కాదు)
  const dikName = heading == null ? "" : dikOf(heading).name;
  useEffect(() => {
    if (dikName) setSpokenDik(dikName);
  }, [dikName]);

  let p: ReturnType<typeof todayPanchang> | null = null;
  let sunAz: number | null = null;
  let city = "";
  if (now) {
    try {
      p = todayPanchang(now);
      const loc = savedLocation() ?? defaultPlace(now); // భారత్‌లో null = హైదరాబాద్ (పంచాంగం లాగే)
      city = loc.city ?? "";
      sunAz = sunriseAzimuth(now, loc.lat);
    } catch {
      p = null;
    }
  }
  const num = (s: string) => (te ? toTeluguDigits(s) : s);
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = now ? num(`${now.getHours() % 12 || 12}:${pad(now.getMinutes())}`) : "";
  const timeSec = now ? num(`${now.getHours() % 12 || 12}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`) : "";
  const part = now ? dayPart(now.getHours()) : "";
  const tithi = p ? (/అమావాస్య|పౌర్ణమి/.test(p.tithi) ? p.tithi : `${p.pakshaFull} ${p.tithi}`) : "";
  const dayLine = p ? `${p.vara} · ${tithi} · ${p.nak} నక్షత్రం` : "";
  const sunDik = sunAz != null ? dikOf(sunAz).name : "";
  const sunLine = p && sunAz != null ? `ఈ రోజు సూర్యోదయం ${num(p.sunrise)} — ${sunDik} వైపు (${num(String(Math.round(sunAz)))}°)${city ? `, ${city}` : ""}` : "";

  const speak = () => {
    const t = heading == null ? `ఇప్పుడు ${part} ${time}.` : `ఇప్పుడు ${part} ${time}. మీరు ${dikOf(heading).name} వైపు చూస్తున్నారు. దిక్పాలకుడు ${dikOf(heading).lord}.`;
    void say(t);
  };

  const share = async () => {
    setBusy(true);
    setMsg("");
    try {
      const blob = await shareImage({ time, part, dayLine, heading, sunLine, city, te });
      if (!blob) throw new Error("canvas");
      const facing = heading == null ? "" : `\nనేను ${dikOf(heading).name} వైపు ఉన్నాను (${num(String(Math.round(heading)))}°).`;
      const text = `ఇప్పుడు ${part} ${time} · ${dayLine}${facing}${sunLine ? `\n${sunLine}` : ""}\n\nరత్నాలబాల గడియారం, దిక్సూచి: ${SITE}`;
      const r = await sharePoster([blob], text, () => "ratnalabala-diksuchi.png");
      if (r === "downloaded") setMsg("చిత్రం దించుకున్నాం. WhatsApp తెరుచుకుంది — అక్కడ ఆ చిత్రం జత చేయండి.");
    } catch {
      setMsg("పంపడం కాలేదు. మళ్ళీ ప్రయత్నించండి.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="rb-diks-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="దిక్సూచి: మీరు ఏ దిక్కు వైపు ఉన్నారో చూడండి">
        <ExploreIcon size={22} aria-hidden="true" />
        <span>దిక్కు</span>
      </button>

      <Dialog open={open} onClose={close} fullWidth maxWidth="xs" aria-labelledby="rb-diks-title" slotProps={{ paper: { className: "rb-diks" } }}>
        <DialogTitle id="rb-diks-title" className="rb-diks__title">
          <span>
            <ExploreIcon size={22} aria-hidden="true" /> గడియారం · దిక్సూచి
          </span>
          <IconButton onClick={close} aria-label="మూసివేయండి" size="small">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent className="rb-diks__body">
          <p className="rb-diks__time">
            {timeSec} <small>{part}</small>
          </p>
          {dayLine && <p className="rb-diks__day">{dayLine}</p>}

          <Rose heading={heading} sunAz={sunAz} east={east} />

          <p className={`rb-diks__facing${east ? " is-east" : ""}`} aria-hidden="true">
            {heading == null ? "ఫోన్ తిప్పితే దిక్కు కనిపిస్తుంది" : (
              <>
                <span>
                  <b>{dikOf(heading).name}</b> వైపు · {num(String(Math.round(norm(heading))))}°
                </span>
                <span className="rb-diks__lord">దిక్పాలకుడు: {dikOf(heading).lord}</span>
              </>
            )}
          </p>
          <p className="rb-sr-only" aria-live="polite">{spokenDik ? `మీరు ${spokenDik} వైపు ఉన్నారు` : ""}</p>
          {east && <p className="rb-diks__east">తూర్పు ముఖం — పూజకు, సంధ్యావందనానికి సరైన దిక్కు</p>}
          {sunLine && (
            <p className="rb-diks__sun-line">
              <SunriseIcon size={18} aria-hidden="true" /> {sunLine}
            </p>
          )}

          {heading == null && !err && (
            <Button variant="contained" onClick={start} startIcon={<ExploreIcon size={18} />} className="rb-diks__start">
              దిక్సూచి ప్రారంభించండి
            </Button>
          )}
          {err && (
            <p className="rb-diks__err" role="alert">
              <InfoIcon size={18} aria-hidden="true" /> {err}
            </p>
          )}

          <div className="rb-diks__actions">
            <Button variant="outlined" onClick={speak} startIcon={<SpeakerIcon size={18} />}>
              వినండి
            </Button>
            <Button variant="contained" onClick={share} disabled={busy} startIcon={<ShareIcon size={18} />} className="rb-diks__wa">
              {busy ? "తయారవుతోంది…" : "WhatsApp లో పంపండి"}
            </Button>
          </div>
          <Button size="small" variant="text" onClick={flipDigits} startIcon={<SwapIcon size={16} />} className="rb-diks__digits">
            {te ? "English అంకెలు (123)" : "తెలుగు అంకెలు (౧౨౩)"}
          </Button>
          {msg && <p className="rb-diks__msg" role="status">{msg}</p>}

          <details className="rb-diks__tips">
            <summary>సరిగా రావాలంటే</summary>
            <ul>
              <li>ఫోన్‌ను బల్ల మీద పెట్టినట్టు సమతలంగా పట్టుకోండి.</li>
              <li>దిక్కు తప్పుగా వస్తే ఫోన్‌ను గాలిలో "8" ఆకారంలో రెండు మూడు సార్లు తిప్పండి.</li>
              <li>ఇనుము, magnet, magnet ఉన్న ఫోన్ cover దగ్గర దిక్కు మారవచ్చు.</li>
              <li>పై పసుపు త్రికోణం = మీ ఫోన్ పై భాగం చూపే దిక్కు. నారింజ చుక్క = ఈ రోజు సూర్యోదయ దిక్కు.</li>
              <li>ఇది అయస్కాంత ఉత్తరం; భారత్‌లో నిజమైన ఉత్తరానికి 1–2° తేడా మాత్రమే.</li>
              <li>అంతా మీ ఫోన్‌లోనే. మీ దిక్కు, స్థానం ఎక్కడికీ పంపము.</li>
            </ul>
          </details>
        </DialogContent>
      </Dialog>
    </>
  );
}

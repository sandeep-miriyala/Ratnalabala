"use client";

/* ═══════════════════════════════════════════════════════════════
   తెలుగు గడియారం — పేరు పట్టీలో (పైన మాత్రమే), చిన్నగా

   • చిన్న గుండ్రని గడియారం (౧ ౨ ౩ అంకెలు) + "౬:౧౦ ఉదయం" + వారం · తిథి
   • నొక్కితే yuktai Popover: సెకన్లతో సమయం (English కూడా), సూర్యోదయం నుంచి ఘడియలు · విఘడియలు,
     తిథి, నక్షత్రం, సూర్యోదయం / సూర్యాస్తమయం, తెలుగు ⇄ English అంకెలు
   • సెకనుకొకసారి కదులుతుంది; tab కనిపించనప్పుడు ఆగుతుంది
   • సమయం browser లోనే — server HTML లో ఖాళీ చోటు (hydration తేడా లేదు)
   • Styles: globals.css "rb-tclock-*"
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from "react";
import { Button, Popover } from "@yuktishaalaa/yuktai/ui";
import { SunriseIcon, SunsetIcon, ClockIcon, SwapIcon } from "@yuktishaalaa/yuktai/icons";
import { todayPanchang } from "@/lib/panchangam/todayCached";
import { toTeluguDigits } from "@/lib/teluguDigits";

const TE_NUMS = ["౧౨", "౧", "౨", "౩", "౪", "౫", "౬", "౭", "౮", "౯", "౧౦", "౧౧"];
const DIGITS_KEY = "rb-clock-digits";

function dayPart(h: number) {
  if (h < 4) return "రాత్రి";
  if (h < 12) return "ఉదయం";
  if (h < 16) return "మధ్యాహ్నం";
  if (h < 19) return "సాయంత్రం";
  return "రాత్రి";
}

/** గుండ్రని గడియారం (అలంకారం; సమయం మాటల్లో పక్కనే ఉంది) */
function Face({ now, te, size }: { now: Date; te: boolean; size: number }) {
  const small = size < 80;
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  return (
    <svg viewBox="-60 -60 120 120" width={size} height={size} className="rb-tclock__face" aria-hidden="true" focusable="false">
      <circle r="57" className="rb-tclock__rim" />
      <circle r="51" className="rb-tclock__dial" />
      {TE_NUMS.map((t, i) => {
        if (small && i % 3) return null; // చిన్న గడియారంలో ౧౨ ౩ ౬ ౯ మాత్రమే (చదవగలిగేలా)
        const a = (i * Math.PI) / 6;
        return (
          <text key={i} x={Math.sin(a) * (small ? 36 : 40)} y={-Math.cos(a) * (small ? 36 : 40) + (small ? 8 : 5)} textAnchor="middle" className={small ? "rb-tclock__num rb-tclock__num--big" : "rb-tclock__num"}>
            {te ? t : String(i === 0 ? 12 : i)}
          </text>
        );
      })}
      <line y2="-24" className="rb-tclock__h" transform={`rotate(${(h % 12) * 30 + m * 0.5})`} />
      <line y2="-36" className="rb-tclock__m" transform={`rotate(${m * 6 + s * 0.1})`} />
      <line y1="8" y2="-42" className="rb-tclock__s" transform={`rotate(${s * 6})`} />
      <circle r="3.5" className="rb-tclock__pin" />
    </svg>
  );
}

export default function TeluguClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [te, setTe] = useState(true);
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setNow(new Date());
    try {
      if (localStorage.getItem(DIGITS_KEY) === "en") setTe(false);
    } catch {
      /* private mode */
    }
    let id = 0;
    const start = () => {
      window.clearInterval(id);
      if (document.visibilityState === "visible") id = window.setInterval(() => setNow(new Date()), 1000);
    };
    const onVis = () => {
      setNow(new Date());
      start();
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const flipDigits = () => {
    setTe((v) => {
      try {
        localStorage.setItem(DIGITS_KEY, v ? "en" : "te");
      } catch {
        /* private mode */
      }
      return !v;
    });
  };

  if (!now) return <span className="rb-tclock rb-tclock--wait" aria-hidden="true" />;

  let p: ReturnType<typeof todayPanchang> | null = null;
  try {
    p = todayPanchang(now);
  } catch {
    p = null;
  }

  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const pad = (n: number) => String(n).padStart(2, "0");
  const hm = `${h % 12 || 12}:${pad(m)}`;
  const hms = `${hm}:${pad(s)}`;
  const num = (x: string) => (te ? toTeluguDigits(x) : x);
  const tithi = p ? (/అమావాస్య|పౌర్ణమి/.test(p.tithi) ? p.tithi : `${p.pakshaFull} ${p.tithi}`) : "";

  // సూర్యోదయం నుంచి: 1 ఘడియ = 24 నిమిషాలు, 1 విఘడియ = 24 సెకన్లు
  let ghadi = "";
  if (p) {
    let since = h + m / 60 + s / 3600 - p.srH;
    if (since < 0) since += 24;
    const vig = Math.floor((since * 3600) / 24);
    ghadi = `${num(String(Math.floor(vig / 60)))} ఘడియలు ${num(String(vig % 60))} విఘడియలు`;
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="rb-tclock"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`తెలుగు గడియారం: ${dayPart(h)} ${hm}${p ? `, ${p.vara}, ${tithi}` : ""}. పూర్తి పంచాంగం కోసం నొక్కండి`}
      >
        <Face now={now} te={te} size={52} />
        <span className="rb-tclock__words" aria-hidden="true">
          <span className="rb-tclock__time">
            {num(hm)} <small>{dayPart(h)}</small>
          </span>
          {p && <span className="rb-tclock__day">{p.vara} · {tithi}</span>}
        </span>
      </button>

      <Popover
        open={open}
        anchorEl={btnRef.current}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { className: "rb-tclock-pop" } }}
      >
        <div role="dialog" aria-label="తెలుగు గడియారం, ఈ రోజు పంచాంగం" className="rb-tclock-pop__in">
          <Face now={now} te={te} size={130} />
          <div className="rb-tclock-pop__text">
            <p className="rb-tclock-pop__kicker">
              <ClockIcon size={16} aria-hidden="true" /> తెలుగు గడియారం
            </p>
            <p className="rb-tclock-pop__time">
              {num(hms)} <small>{dayPart(h)}</small>
            </p>
            {te && <p className="rb-tclock-pop__en">({hms})</p>}
            {p && (
              <>
                <p>సూర్యోదయం నుంచి <b>{ghadi}</b></p>
                <p><b>{p.vara} · {tithi} · {p.nak} నక్షత్రం</b></p>
                <p className="rb-tclock-pop__sun">
                  <SunriseIcon size={16} aria-hidden="true" /> సూర్యోదయం {num(p.sunrise)}
                  <SunsetIcon size={16} aria-hidden="true" /> సూర్యాస్తమయం {num(p.sunset)}
                </p>
              </>
            )}
            <Button size="small" variant="outlined" onClick={flipDigits} startIcon={<SwapIcon size={16} />} className="rb-tclock-pop__flip">
              {te ? "English అంకెలు (123)" : "తెలుగు అంకెలు (౧౨౩)"}
            </Button>
          </div>
        </div>
      </Popover>
    </>
  );
}

"use client";

/* మెనూ రంగు ఎంపిక (వాజసనేయీ NavColorPicker లాగే). రెండు రూపాలు:
   variant="bar"  → పై పట్టీలో చిన్న రంగు చుక్క బటన్, నొక్కితే జాబితా
   variant="list" → ☰ మెనూ లోపల రంగు చుక్కల వరుస (ఫోన్‌లో)
   ఎంపిక ఈ పరికరంలోనే (lib/navColor.ts). */

import { useEffect, useId, useRef, useState } from "react";
import { PaletteIcon, CheckIcon } from "@yuktishaalaa/yuktai/icons";
import { NAV_CHOICES, SITE_NAV, savedNavColor, saveNavColor, applyNavColor } from "@/lib/navColor";

function useNavColor(): [string, (c: string) => void] {
  const [color, setColor] = useState("");
  useEffect(() => {
    const c = savedNavColor();
    setColor(c);
    applyNavColor(c);
    const on = (e: Event) => setColor(String((e as CustomEvent).detail ?? ""));
    window.addEventListener("rb-nav-color", on);
    return () => window.removeEventListener("rb-nav-color", on);
  }, []);
  return [color, (c: string) => saveNavColor(c)];
}

function Swatches({ color, choose, name }: { color: string; choose: (c: string) => void; name: string }) {
  return (
    <div className="rb-navc__list" role="radiogroup" aria-label="మెనూ రంగు">
      {NAV_CHOICES.map((c) => {
        const on = color === c.value;
        return (
          <label key={c.value || "site"} className={on ? "rb-navc__opt is-on" : "rb-navc__opt"}>
            <input type="radio" name={name} checked={on} onChange={() => choose(c.value)} />
            <span className="rb-navc__swatch" style={{ background: c.value || SITE_NAV }} aria-hidden="true">
              {on && <CheckIcon size={16} />}
            </span>
            <span className="rb-navc__name">{c.te}</span>
          </label>
        );
      })}
    </div>
  );
}

export default function NavColorPicker({ variant = "bar" }: { variant?: "bar" | "list" }) {
  const [color, choose] = useNavColor();
  const [open, setOpen] = useState(false);
  // పై పట్టీ overflow: hidden — అందుకే జాబితా fixed గా, బటన్ కింద (పట్టీ బయట కనిపించేలా)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        (box.current?.querySelector("button") as HTMLButtonElement | null)?.focus();
      }
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    // తెరవగానే ఎంచుకున్న రంగుకు focus
    window.setTimeout(() => (box.current?.querySelector(".rb-navc__opt.is-on input") as HTMLInputElement | null)?.focus(), 0);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  if (variant === "list") {
    return (
      <div className="rb-navc rb-navc--list">
        <p className="rb-navc__title">
          <PaletteIcon size={20} aria-hidden="true" /> మెనూ రంగు
        </p>
        <Swatches color={color} choose={choose} name={`${id}-l`} />
        <p className="rb-navc__note">ఈ పరికరంలో మాత్రమే గుర్తుంటుంది.</p>
      </div>
    );
  }

  return (
    <div className="rb-navc" ref={box}>
      <button
        type="button"
        className="rb-nav__icon-btn rb-navc__btn"
        aria-label="మెనూ రంగు మార్చండి"
        title="మెనూ రంగు"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ top: r.bottom + 10, right: Math.max(8, window.innerWidth - r.right) });
          setOpen((v) => !v);
        }}
      >
        <PaletteIcon size={20} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="rb-navc__panel" style={pos ? { position: "fixed", top: pos.top, right: pos.right } : undefined}>
          <p className="rb-navc__title">మెనూ రంగు</p>
          <Swatches color={color} choose={choose} name={`${id}-b`} />
          <p className="rb-navc__note">ఈ పరికరంలో మాత్రమే గుర్తుంటుంది.</p>
        </div>
      )}
    </div>
  );
}

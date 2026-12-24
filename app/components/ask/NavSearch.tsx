"use client";

/* ప్రతి పేజీలోనూ పైన ఒకే వెతుకు బటన్ — నొక్కితే చిన్న పెట్టె తెరుచుకుంటుంది, టైప్ చేస్తుండగానే
   సూచనలు (పద్యం/కథ/సామెత/మాల) కనిపిస్తాయి; ఏదైనా నొక్కితే ఆ పేజీకి. పూర్తిగా వెతకాలంటే (ప్రశ్నలా
   అడగాలంటే) ముఖ పేజీ చాట్‌కు తీసుకెళ్తుంది, అక్కడే జవాబు ఇస్తుంది (RatnaChat.tsx, ?ask=…).
   ఇంగ్లీష్ అక్షరాలతో టైప్ చేసినా పనిచేస్తుంది (lib/ask/translit.ts). */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Popover, IconButton, Tooltip, InputBase } from "@yuktishaalaa/yuktai/ui";
import { SearchRounded as SearchRoundedIcon } from "@/lib/yuktai-icons";
import { ArrowForwardRounded as ArrowForwardRoundedIcon } from "@/lib/yuktai-icons";
import { KIND_LABEL, suggest, type Item } from "@/lib/ask/core";
import { loadIndex } from "@/lib/ask/index-data";
import { expandQuery } from "@/lib/ask/translit";

export default function NavSearch() {
  const router = useRouter();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<Item[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const open = Boolean(anchor);

  useEffect(() => {
    const text = q.trim();
    if (!text) { setSuggestions([]); return; }
    let cancelled = false;
    void loadIndex().then((ix) => {
      if (!cancelled) setSuggestions(suggest(ix, expandQuery(text), 8));
    });
    return () => { cancelled = true; };
  }, [q]);

  const openPopover = (e: React.MouseEvent<HTMLElement>) => {
    setAnchor(e.currentTarget);
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const close = () => {
    setAnchor(null);
    setQ("");
    setSuggestions([]);
  };
  const goChat = () => {
    const text = q.trim();
    close();
    router.push(text ? `/?style=chat&ask=${encodeURIComponent(text)}` : "/?style=chat");
  };

  return (
    <>
      <Tooltip title="వెతకండి">
        <IconButton onClick={openPopover} aria-label="వెతకండి" aria-haspopup="dialog" aria-expanded={open} className="rb-nav__icon-btn">
          <SearchRoundedIcon />
        </IconButton>
      </Tooltip>
      <Popover
        open={open}
        onClose={close}
        anchorEl={anchor}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { className: "rb-navsearch__pop" } }}
      >
        <form
          className="rb-navsearch"
          onSubmit={(e) => {
            e.preventDefault();
            goChat();
          }}
        >
          <label className="rb-navsearch__field">
            <SearchRoundedIcon aria-hidden="true" />
            <InputBase
              inputRef={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="పద్యం, కథ, సామెత, మాల వెతకండి… (English లో కూడా)"
              inputProps={{ "aria-label": "వెతకండి", type: "search" }}
            />
          </label>
          {suggestions.length > 0 && (
            <ul className="rb-navsearch__list" role="listbox" aria-label="సూచనలు">
              {suggestions.map((s) => (
                <li key={`${s.k}-${s.u}-${s.t}`}>
                  <Link href={s.u} onClick={close} className="rb-navsearch__item">
                    <span className="rb-navsearch__kind">{KIND_LABEL[s.k]}</span>
                    <span className="rb-navsearch__title">{s.t}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="rb-navsearch__more" onClick={goChat}>
            చాట్‌లో పూర్తిగా వెతకండి <ArrowForwardRoundedIcon aria-hidden="true" />
          </button>
        </form>
      </Popover>
    </>
  );
}

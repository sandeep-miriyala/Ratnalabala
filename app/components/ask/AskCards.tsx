"use client";

/* చాట్ జవాబు కార్డులు: json-render spec → మన కార్డులు (catalog: lib/ask/cards.ts) */

import Link from "next/link";
import type { Spec } from "@json-render/core";
import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { BookIcon, ChatIcon, QuoteIcon, GridIcon } from "@yuktishaalaa/yuktai/icons";
import { askCatalog } from "@/lib/ask/cards";
import { KIND_LABEL, type Kind } from "@/lib/ask/core";

const KIND_ICON: Record<Kind, typeof BookIcon> = { p: QuoteIcon, s: BookIcon, m: ChatIcon, g: GridIcon };

const { registry } = defineRegistry(askCatalog, {
  components: {
    Answer: ({ props, children }) => (
      <div className="rb-ask-cards">
        {children}
        {props.footer && <p className="rb-ask-meta">{props.footer}</p>}
      </div>
    ),
    Note: ({ props }) => <p className={props.tone === "none" ? "rb-ask-note is-none" : "rb-ask-note"}>{props.text}</p>,
    ItemCard: ({ props }) => {
      const Icon = KIND_ICON[props.kind];
      return (
        <article className={`rb-ask-card is-${props.kind}${props.main ? " is-main" : ""}`}>
          <p className="rb-ask-card__meta">
            <span className="rb-ask-card__chip">
              <Icon size={16} aria-hidden="true" /> {KIND_LABEL[props.kind]}
            </span>
            <span>
              {props.collection}
              {props.author ? ` · ${props.author}` : ""}
            </span>
          </p>
          {props.kind !== "m" && <h3 className="rb-ask-card__title">{props.title}</h3>}
          {props.text && <p className={props.kind === "p" ? "rb-ask-card__text is-verse" : "rb-ask-card__text"}>{props.text}</p>}
          {props.moral && (
            <p className="rb-ask-card__moral">
              <strong>నీతి:</strong> {props.moral}
            </p>
          )}
          <Link href={props.href} className="rb-ask-card__link">
            {props.kind === "g" ? `${props.title} తెరవండి →` : `${props.collection} పేజీకి వెళ్ళండి →`}
          </Link>
        </article>
      );
    },
    MoreList: ({ props, children }) => (
      <section className="rb-ask-cards__more">
        <p className="rb-ask-more-title">{props.title}</p>
        <div className="rb-ask-cards__grid">{children}</div>
      </section>
    ),
    Links: ({ props }) => (
      <nav className="rb-ask-cards__links" aria-label={props.title}>
        <p>{props.title}</p>
        <ul className="rb-ask-related">
          {props.links.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    ),
  },
});

export default function AskCards({ spec }: { spec: Spec }) {
  return (
    <JSONUIProvider registry={registry}>
      <Renderer spec={spec} registry={registry} />
    </JSONUIProvider>
  );
}

import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import { withEve } from "eve/next";
import { randomUUID } from "node:crypto";

const isDev = process.env.NODE_ENV === "development";

/* New revision on every deploy so the offline cache refreshes.
   Off Vercel (local `next build`), a random id instead of a fixed
   "dev", which would never invalidate. */
const precacheRevision = process.env.VERCEL_GIT_COMMIT_SHA ?? randomUUID();

/* Build time = deploy time (Vercel builds on every deploy).
   Footer shows it as "🔄 చివరి మార్పు: 11 అక్టో 2026, 6:29 PM" (IST). */
const deployedAt = new Date().toISOString();

/* ═══════════════════════════════════════════
   HEADERS
═══════════════════════════════════════════ */

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  /* Stops other sites from showing this site inside a hidden frame
     (clickjacking). Safe on its own: it doesn't restrict scripts,
     styles or fonts, so nothing on the site breaks. */
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" }, // older browsers
  /* Camera + mic (speech features) and location (పంచాంగం "నా ప్రదేశం":
     సూర్యోదయం మీ ఊరి ప్రకారం) only for this site; everything else the
     site never uses is switched off. పాత geolocation=() ఉంటే బ్రౌజర్ అడగకుండానే
     నిరాకరిస్తుంది — "ప్రదేశం దొరకలేదు" bug అదే. */
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), browsing-topics=()",
  },
];

/* Needed for SharedArrayBuffer / multi-threaded WASM.
   Note: COOP "same-origin" breaks sign-in popups from other sites,
   and COEP blocks third-party iframes (YouTube, Google Forms embeds)
   that don't opt in. If only some pages run WASM, list just those
   routes here instead of the whole site. */
const ISOLATION_HEADERS = [
  { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const ONE_YEAR = 60 * 60 * 24 * 365;
const THIRTY_DAYS = 60 * 60 * 24 * 30;

/* ═══════════════════════════════════════════
   API SHORTCUTS → /api/main
   Same list as before, written once.
═══════════════════════════════════════════ */

const API_FN_ROUTES = [
  "aksharamala",
  "gita",
  "rag_chat",
  "reading_recommendations",
  "sametalu_agent",
] as const;

/* ═══════════════════════════════════════════
   SERWIST (service worker / offline)

   ⚠ Next.js 16 builds with Turbopack by default, and this
   withSerwist wrapper only works with webpack. Build with
   `next build --webpack`, or move to Serwist's configurator
   mode (works with Turbopack).
═══════════════════════════════════════════ */

const withSerwist = withSerwistInit({
  disable: isDev,

  swSrc: "sw.ts",
  swDest: "public/sw.js",

  /* Don't auto-reload when the connection comes back: a reader
     could lose a half-typed question, and Next.js (useOffline below)
     already retries pending requests on its own. */
  reloadOnOnline: false,

  additionalPrecacheEntries: isDev
    ? []
    : [
        { url: "/", revision: precacheRevision },
        { url: "/offline.html", revision: precacheRevision },
      ],
});

/* ═══════════════════════════════════════════
   NEXT CONFIG
═══════════════════════════════════════════ */

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // don't advertise "X-Powered-By: Next.js"

  /* Footer → "చివరి మార్పు" (read in the browser as process.env.NEXT_PUBLIC_DEPLOYED_AT) */
  env: { NEXT_PUBLIC_DEPLOYED_AT: deployedAt },

  /* Next.js 16.4: Cache Components + Partial Prefetching.
     • Pages are prerendered as a static shell, so tapping a menu shows the page at once
     • Going to another menu and back keeps the page's state (<Activity hidden>):
       a PDF Q&A, a half-made poster, a story stay where they were
     • Nothing is cached unless marked "use cache"; segment configs like
       dynamic / revalidate / fetchCache / dynamicParams / runtime="edge" fail the build
     • No Math.random() / Date.now() / new Date() during render (only in effects / handlers)
     • A "use client" page cannot export ensureStatic; put it in a server page.tsx
     • Check that the build still passes with `next build --webpack` (Serwist) */
  cacheComponents: true,
  partialPrefetching: true, // set it explicitly; leaving it out logs a warning

  transpilePackages: ["@yuktishaalaa/yuktai"],

  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },

      { source: "/((?!wasm/).*)", headers: ISOLATION_HEADERS },

      {
        source: "/wasm/:path*",
        headers: [
          { key: "Content-Type", value: "application/wasm" },
          { key: "Cache-Control", value: `public, max-age=${THIRTY_DAYS}, stale-while-revalidate=${THIRTY_DAYS}` },
        ],
      },

      /* Service worker must never be cached, or updates get stuck
         on readers' phones until the browser decides to re-check */
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },

      /* Manifest: short cache so icon/name changes show up */
      {
        source: "/manifest.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
      },

      /* Telugu fonts are large and almost never change: cache them
         so pages open fast on slow mobile data. If you replace a
         font file, give it a new file name. */
      {
        source: "/Fonts/:path*",
        headers: [{ key: "Cache-Control", value: `public, max-age=${ONE_YEAR}, immutable` }],
      },

      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: `public, max-age=${THIRTY_DAYS}` }],
      },
    ];
  },

  async rewrites() {
    // పరీక్షల్లో మాత్రమే: RB_API_EMULATOR=http://127.0.0.1:4100 తో build చేస్తే Python API బదులు
    // emulate (tests/emulate/ratnalabala-api.mjs) కి వెళ్తుంది. Vercel లో ఈ env ఉండదు.
    const api = process.env.RB_API_EMULATOR ? `${process.env.RB_API_EMULATOR.replace(/\/$/, "")}/api/main` : "/api/main";
    return [
      ...(process.env.RB_API_EMULATOR ? [{ source: "/api/main", destination: api }] : []),
      // These use ?endpoint= (the others use ?__fn=)
      { source: "/api/extract-news", destination: `${api}?endpoint=extract-news` },
      // WebMCP search (retrieval only, no AI answer). ?query= is passed through.
      { source: "/api/search", destination: `${api}?endpoint=bhavalamala-search` },
      // Google తో ప్రవేశం (ఐచ్ఛికం): Google Console లో redirect URI = https://<site>/api/auth/google
      { source: "/api/auth/google/start", destination: `${api}?endpoint=google_start` },
      { source: "/api/auth/google", destination: `${api}?endpoint=google_callback` },
      // "మన తిథులు" Google Calendar ఏకీకరణ (ఐచ్ఛికం): Google Console లో ఇంకో redirect URI జోడించండి:
      // https://<site>/api/auth/calendar/callback
      { source: "/api/auth/calendar/start", destination: `${api}?endpoint=calendar_start` },
      { source: "/api/auth/calendar/callback", destination: `${api}?endpoint=calendar_callback` },
      { source: "/api/calendar/status", destination: `${api}?endpoint=calendar_status` },
      { source: "/api/calendar/set-city", destination: `${api}?endpoint=calendar_set_city` },
      { source: "/api/calendar/disconnect", destination: `${api}?endpoint=calendar_disconnect` },

      ...API_FN_ROUTES.map((fn) => ({
        source: `/api/${fn}`,
        destination: `${api}?__fn=${fn}`,
      })),
    ];
  },

  // రత్నాలబాల MCP (app/api/mcp): పద్యాలు, సామెతలు function లోనే చదువుతుంది
  outputFileTracingIncludes: {
    "/api/mcp": ["./poems/**/*.md", "./public/ssmetalamala/*.json"],
    // రోజూ పాఠం వీడియో (app/api/poem-video): ffmpeg binary function తో పాటు వెళ్ళాలి
    "/api/poem-video": ["./node_modules/ffmpeg-static/ffmpeg"],
  },

  experimental: {
    /* Next.js 16.3+: when the network drops, navigations, prefetches
       and Server Actions wait and retry once the connection returns
       instead of failing. Also enables useOffline() from "next/offline".
       Experimental: Next.js doesn't yet recommend it for production. */
    useOffline: true,

  },

  turbopack: {},

  /* ఖతి మాల → PowerPoint (pptxgenjs): its code mentions node:fs / node:https
     for Node.js only; in the browser they are never used. Without this,
     webpack stops with "UnhandledSchemeError: node:https". */
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:(fs|https)$/, (r: { request: string }) => {
          r.request = r.request.replace(/^node:/, "");
        })
      );
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, https: false };
    }
    return config;
  },
};

// Serwist wrapper
const config = withSerwist(nextConfig);

// Eve only during development
export default isDev ? withEve(config) : config;
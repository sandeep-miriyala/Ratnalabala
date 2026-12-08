
/// <reference lib="webworker" />

import {
  Serwist,
  NetworkFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from "serwist";

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST:
    | (string | { url: string; revision: string | null })[]
    | undefined;
};

// v8: పాత icons, బొమ్మలు యాప్‌లో (PWA) ఇరుక్కుపోకుండా పాత cache లు తుడిచేస్తుంది
const CACHE_VERSION = "v8";

const PAGE_CACHE = `pages-cache-${CACHE_VERSION}`;
const ASSET_CACHE = `asset-cache-${CACHE_VERSION}`;
const MARKDOWN_CACHE = `markdown-cache-${CACHE_VERSION}`;

const OFFLINE_URL = "/offline.html";

const ACTIVE_CACHE_NAMES = new Set([
  PAGE_CACHE,
  ASSET_CACHE,
  MARKDOWN_CACHE,
]);

// Do not apply production caching rules to local development.
const isDevelopment = (url: URL) =>
  url.hostname === "localhost" ||
  url.hostname === "127.0.0.1";

const isApiRequest = (url: URL) =>
  url.pathname.startsWith("/api/");

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST || [],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,

  runtimeCaching: [
    // Analytics should always use the network.
    {
      matcher: ({ url }) =>
        url.pathname.startsWith("/_vercel/"),
      handler: new NetworkOnly(),
    },

    // Static assets (బొమ్మలు, icons, ఫాంట్లు): cache నుంచి వెంటనే చూపించి, వెనకాల కొత్తది తెస్తుంది.
    // ఇంతకు ముందు CacheFirst: ఒకసారి cache అయిన బొమ్మ / icon ఎప్పటికీ మారేది కాదు —
    // అందుకే యాప్ (PWA) లో పాత రూపం, వెబ్‌సైట్‌లో కొత్త రూపం కనిపించేవి. ఇప్పుడు PWA = website.
    {
      matcher: ({ request, url }) =>
        !isDevelopment(url) &&
        !isApiRequest(url) &&
        !url.pathname.startsWith("/_next/") &&
        ["style", "script", "image", "font"].includes(
          request.destination
        ),
      handler: new StaleWhileRevalidate({
        cacheName: ASSET_CACHE,
        plugins: [
          {
            cacheWillUpdate: async ({ response }) =>
              response?.status === 200 ? response : null,
          },
        ],
      }),
    },

    // Markdown files.
    {
      matcher: ({ url }) =>
        !isDevelopment(url) &&
        url.pathname.endsWith(".md"),
      handler: new StaleWhileRevalidate({
        cacheName: MARKDOWN_CACHE,
        plugins: [
          {
            cacheWillUpdate: async ({ response }) =>
              response?.status === 200 ? response : null,
          },
        ],
      }),
    },

    // HTML navigation requests.
    {
      matcher: ({ request, url }) =>
        !isDevelopment(url) &&
        !isApiRequest(url) &&
        request.mode === "navigate" &&
        !url.pathname.startsWith("/_vercel/"),
      handler: new NetworkFirst({
        cacheName: PAGE_CACHE,
        networkTimeoutSeconds: 3,
        plugins: [
          {
            cacheWillUpdate: async ({ response }) =>
              response?.status === 200 ? response : null,
          },
        ],
      }),
    },
  ],
});

// Offline fallback.
serwist.setCatchHandler(async ({ request }) => {
  if (request.mode === "navigate") {
    return (
      (await caches.match(OFFLINE_URL)) ||
      new Response("You are offline.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      })
    );
  }

  // Try an existing cached response before returning an error.
  const cached = await caches.match(request);

  if (cached) return cached;

  return new Response("Resource unavailable offline.", {
    status: 503,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
});

serwist.addEventListeners();

// Cache only the offline page during installation.
// Avoid a burst of route requests while the worker installs.
self.addEventListener("install", (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(PAGE_CACHE).then(async (cache) => {
      try {
        await cache.add(OFFLINE_URL);
      } catch (error) {
        console.warn(
          "Could not cache offline page:",
          error
        );
      }
    })
  );
});

// Remove old application caches.
self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(
            (name) =>
              /^(pages-cache|asset-cache|markdown-cache)-/.test(
                name
              ) &&
              !ACTIVE_CACHE_NAMES.has(name)
          )
          .map((name) => caches.delete(name))
      )
    )
  );
});

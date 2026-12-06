
/// <reference lib="webworker" />

import {
  Serwist,
  CacheFirst,
  NetworkFirst,
  NetworkOnly,
  ExpirationPlugin,
} from "serwist";

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST:
    | (string | { url: string; revision: string | null })[]
    | undefined;
};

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

    // Static assets: production only.
    {
      matcher: ({ request, url }) =>
        !isDevelopment(url) &&
        !isApiRequest(url) &&
        !url.pathname.startsWith("/_next/") &&
        ["style", "script", "image", "font"].includes(
          request.destination
        ),
      handler: new CacheFirst({
        cacheName: ASSET_CACHE,
        plugins: [
          {
            cacheWillUpdate: async ({ response }) =>
              response?.status === 200 ? response : null,
          },
        ],
      }),
    },

    // Prefer current content online, but keep a bounded offline copy.
    {
      matcher: ({ url }) =>
        !isDevelopment(url) &&
        url.pathname.endsWith(".md"),
      handler: new NetworkFirst({
        cacheName: MARKDOWN_CACHE,
        networkTimeoutSeconds: 3,
        plugins: [
          {
            cacheWillUpdate: async ({ response }) =>
              response?.status === 200 ? response : null,
          },
          new ExpirationPlugin({
            maxEntries: 2000,
            maxAgeSeconds: 60 * 60 * 24 * 30,
            purgeOnQuotaError: true,
          }),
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

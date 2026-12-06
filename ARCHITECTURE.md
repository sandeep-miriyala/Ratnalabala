# Ratnalabala — Architecture Report

## 1. Scope and summary

This report describes the architecture inferred from the repository's tracked source and configuration. It is a static code review; it does not verify the live Vercel deployment, external services, or runtime environment.

Ratnalabala is a Telugu literature and learning platform built from:

- A Next.js App Router application with React and TypeScript.
- Next.js route handlers and a consolidated Python API function.
- Static Markdown, JSON, and public media content, plus Neon PostgreSQL.
- Browser-side features and persistence, a Serwist-powered PWA, and Rust/WebAssembly modules.
- YuktAI, BAML, and several distinct search, AI, and speech flows.

The broad request flow is:

```text
Reader's browser / installed PWA
  ├─ Next.js pages and React components
  ├─ Browser-side search, preferences, reading data, and offline caches
  ├─ Next.js API route handlers ─────┐
  └─ Rust/WebAssembly tools           │
                                     ▼
                       Python function: api/main.py
                         ├─ Neon PostgreSQL / pgvector
                         ├─ Redis / Vercel KV
                         └─ External AI, speech, and media services

Static content: content/, poems/, mirapoems/, Ugadi108/, data/, public/
```

## 2. Repository inventory

Counts below are for tracked repository files at the time of this review:

| Area | Tracked files | Responsibility |
|---|---:|---|
| `app/` | 183 | Pages, layouts, components, and Next.js API routes |
| `app/` page files | 30 | User-facing App Router pages |
| `app/api/` route handlers | 19 | Next.js HTTP endpoints |
| `lib/` | 29 | Shared feature and browser-side logic |
| `types/` | 3 | Shared TypeScript domain types |
| `api/` | 10 | Python API entry point and supporting handlers |
| `content/` | 1,174 | Primarily Telugu literature and learning content |
| `.py` files | 26 | Python backend, generated client, and scripts |
| `.md` files | 1,285 | Content and repository documentation |

These are source-control counts, not counts of generated files, dependencies, or ignored local files.

## 3. Application structure

### 3.1 Root layout and shared interface

- `app/layout.tsx` sets Telugu document metadata and wraps the site in shared providers and global UI. It also initializes the theme before React loads and includes analytics integrations.
- `app/RootClientLayout.tsx` owns shared client-side state and UI, including navigation, font controls, the footer, install prompt, floating controls, and shared chat/search interfaces. Because it wraps every route, changes here affect the whole app.
- `app/page.tsx` composes the homepage. The chat/classic homepage choice is delegated to the ask/home components.
- `app/components/` contains reusable interface modules: poem/story cards and lists, Telugu data grids, audio and speech tools, font controls, editors, exports, and navigation.
- `app/globals.css` contains global theme and feature styles. YuktAI UI styles are registered by `app/components/YuktaiStyleRegistry.tsx`.
- `lib/malas.ts` is the shared catalogue used to organize the site's learning, literature, and creative modules. `types/poetry.ts` defines the poetry collection metadata and poem types.

### 3.2 User-facing route groups

There are 30 `page.tsx` files. The routes are feature-oriented:

| Feature group | Routes |
|---|---|
| Language and learning | `/aksharamala`, `/guninta`, `/padalamala`, `/sametalu`, `/sandhi`, `/samasa`, `/gnanamala` |
| Literature | `/poems`, `/mirapoems`, `/shatakamu`, `/parabhava`, `/geeta`, `/kathamala`, `/smruthimala`, `/mira`, `/Dedication` |
| Creation and media | `/khatiMala`, `/chitramala`, `/swaramala`, `/lipimala`, `/rahasyabhasha`, `/shailimala`, `/news` |
| Personal and calendar | `/my-reading`, `/panchangam`, `/tithulu` |
| Other | `/`, `/prashnottari`, `/video`, `/test-lab` |

Most pages compose feature components from `app/components/` and use shared logic from `lib/` and data from `data/` or `content/`.

## 4. Content and persistence

### 4.1 Static content

Content is distributed among several repository locations:

- `content/<Collection>/` stores the Markdown poetry collections used by the shatakam pages and related APIs.
- `content/chatbot/`, `content/sametalu/`, and `content/kathamala.json` supply material to the browser-based Ask index.
- `Ugadi108/`, `poems/`, and `mirapoems/` provide additional Markdown content.
- `data/` contains structured learning, story, and proverb data.
- `public/` serves static media, fonts, images, and other downloadable assets.

The shatakam collection is represented in both `types/poetry.ts` (`POETRY_COLLECTIONS`) and `app/api/shatakamu/route.ts` (`POETRY_FOLDERS`). Those definitions and the directory names under `content/` must remain consistent.

### 4.2 Database and browser storage

- **Neon PostgreSQL:** The SQL scripts define the `poets` and `poems` relationship and supporting audit/usage tables. The Python API also accesses PostgreSQL for activity, semantic search, and PDF RAG.
- **pgvector:** The Bhavalamala search uses vector embeddings. PDF Q&A stores sparse vectors in `rag_chunks` and document metadata in `rag_docs`.
- **Redis / Vercel KV:** Redis is used by the page-view route. Vercel KV is used in agent and subscription-related flows.
- **Browser storage:** User preferences and feature state are stored client-side. Examples include Ask conversations, font choices, reading records, family voice recordings, and the tithulu list/location.

Poetry data does not have one universal backing store. Some experiences read Markdown, while database-backed poem experiences go through the Python service. That distinction should be preserved or explicitly migrated when changing the data model.

## 5. API and backend modules

### 5.1 Next.js route handlers

There are 19 handlers under `app/api/`, grouped by purpose:

- **Poems and content:** `getpoems`, `poems`, `shatakamu`, `mirapoems`, `vemana`, `Ugadi108`, `random-poem`, `similar`, `content`, `featured-content`, and `agent/pick-poem`.
- **Files and media:** `media`, `images`, `generatemd`, and `upload`.
- **Site services:** `tts`, `pageview`, `theme`, and `poem-subscriptions`.

For example, `app/api/shatakamu/route.ts` reads Markdown under `content/`. `app/api/getpoems/route.ts` obtains database poems through the Python API. The routes therefore form both a direct content-serving layer and a proxy/facade for backend services.

### 5.2 Python API

`api/main.py` is the Vercel Python function and central request dispatcher. It handles multiple domains, including:

- Database poem retrieval and Markdown-based poem operations.
- Poem explanation and Bhavalamala search/chat.
- PDF upload, question answering, deletion, and health checks.
- Telugu speech synthesis and news text extraction.
- Font selection and activity/usage operations.

`api/_router.py` dispatches selected URL aliases to separate handlers:

| Handler | Main responsibility |
|---|---|
| `api/_aksharamala.py` | Aksharamala search, word suggestions, tracing, and related logging |
| `api/_gita.py` | Bhagavad Gita API handling |
| `api/_rag_chat.py` | Embedding-based retrieval followed by a Groq response |
| `api/_reading_recommendations.py` | Reading recommendation workflow |
| `api/_sametalu_agent.py` | Proverb lookup and explanation |

`api/_activity.py` provides activity logging and summary logic used by the central API. Python dependencies are listed in `api/requirements.txt`.

## 6. Search, AI, speech, and document flows

The repository contains multiple specialized flows rather than one shared AI service:

### Ask: browser-side content search

`app/ask-index.json/route.ts` builds a cached index from site content. `lib/ask/core.ts` performs Telugu tokenization, stemming, and matching in the browser. The design is retrieval from site content, not an LLM-generated answer; chat state is kept locally.

### Poem explanations

`baml_src/poems.baml` defines the poem explanation prompt. The generated `baml_client/` Python package is used by the Python API. The prompt directs the model to answer from the supplied poem rather than inventing unrelated details.

### Bhavalamala semantic search and chat

The main Python API can embed a question, search Neon pgvector, and use Groq to produce an answer. Its WebMCP search path uses retrieval without asking Groq to write an answer.

The separate `api/_rag_chat.py` handler follows another design: it fetches an embeddings index, calls Cohere for query embeddings, and calls Groq for the response. These two retrieval flows should be treated as separate systems unless intentionally consolidated.

### PDF question answering

`app/components/Pdfqa.tsx` sends PDF bytes and questions to the Python API. The backend:

1. Validates and extracts PDF text.
2. Splits extracted text into page-aware chunks.
3. Creates sparse character n-gram TF-IDF vectors.
4. Stores document metadata and chunks in Neon pgvector.
5. Retrieves matching chunks and returns source text with page references.

The implementation documents a 24-hour retention period and uses extractive answers rather than an external text-generation model for this PDF workflow.

### Speech and OCR

`app/api/tts/route.ts` supports multiple speech providers and forwards Svara requests to Python. Browser-side speech capabilities also exist in the UI. `lib/processFile.ts` contains file-processing and OCR-related logic used by upload features.

## 7. PWA, Rust/WASM, Android, and automation

- **PWA:** `sw.ts` defines Serwist service-worker caching for static assets, Markdown, navigations, and offline fallback. `next.config.ts` configures the Serwist wrapper, security headers, rewrites, and build settings.
- **YuktAI:** `yuktai.config.ts` configures the framework layer. `package.json` defines the development and production build scripts; the production build generates BAML code and runs `yuktai build --webpack`.
- **Rust/WebAssembly:** The repository contains a general Rust WASM crate and a Telugu-specific crate. The Telugu crate implements akshara segmentation and drawing-trace scoring, exposed to TypeScript through `lib/telugu-akshara-wasm.ts`. `scripts/build-rust-wasm.mjs` builds its static WASM artifact.
- **Android:** `app/src/main/` contains Android Trusted Web Activity code and resources that wrap the web application.
- **Automation:** `agent/` contains Eve agent, tool, and schedule definitions. Some flows use Vercel KV and WhatsApp delivery. A separate `featured-content-agent/` package is also present. Repository code alone does not establish which automation is currently enabled in production.

## 8. Build, deployment, and testing

- `vercel.json` configures the Next.js application and the Python function at `api/main.py`.
- `next.config.ts` includes PWA setup, rewrites, and response headers. The project build is configured for Webpack because of the Serwist integration.
- Tracked test entry points include `app/tests/aksharamala.spec.ts`, `e2e/pages.spec.mjs`, and `tests/build.test.mjs`. Rust crates also contain unit tests.
- No build or test commands were run for this report.

## 9. Cleanup and architecture recommendations

### Priority 1: Correct the page-view API flow

`app/api/pageview/route.ts` uses a boolean `ready` flag around Redis connection setup. Concurrent first requests can therefore attempt `connect()` at the same time. Its POST handler increments the count but returns `{ ok: true }`, not the updated count. The project rules call for a shared in-progress connection promise and for POST to return the updated count in the same response. The handlers also do not visibly wrap their Redis operations in route-level error handling.

### Priority 2: Make Python API base URL configuration consistent

`app/api/getpoems/route.ts` calls a hard-coded production origin, while `app/api/poems/route.ts` uses `PYTHON_API_URL`. This can make local and staging behavior differ from production. A single configured base URL would reduce environment-specific surprises.

### Priority 3: Document the source of truth for each poem collection

Markdown collections, other Markdown directories, and PostgreSQL-backed poems coexist. Document which source each page and API should use, and keep `POETRY_COLLECTIONS`, `POETRY_FOLDERS`, and content directories aligned. Avoid merging data sources without an explicit migration plan.

### Priority 4: Reduce the responsibilities of `api/main.py`

The central Python function contains a broad mix of unrelated services. Over time, extracting domain logic into focused modules and adding endpoint-level tests would make changes safer. Preserve the current Vercel entry point and route behavior while doing so.

### Priority 5: Increase backend-focused test coverage

The visible tracked test entry points are limited relative to the Python API's endpoint count and the number of separate search, document, and speech flows. Focused Python/API tests would help protect the existing behavior during cleanup.

## 10. Security review

This section identifies source-level risks and hardening opportunities. It is not a penetration test, and it does not establish whether platform-level controls mitigate them in production.

### High-priority items

1. **Restrict the shatakam collection parameter.** `app/api/shatakamu/route.ts` appends the request's `key` directly to a filesystem path. The endpoint should accept only keys from `POETRY_FOLDERS` (with the existing `all` special case) before reading files. The Python API's `safe_collection_path()` is a better pattern to follow.
2. **Harden URL fetching against SSRF and redirects.** The news extractor in `api/main.py` filters some private host strings, but hostname-string checks do not cover every IP representation or DNS resolution to private addresses. Its HTTP client follows redirects; redirect destinations should be validated too. Prefer checking resolved addresses and blocking loopback, private, link-local, and reserved ranges on every hop.
3. **Bound the general upload route.** `app/api/upload/route.ts` buffers the entire uploaded file before processing it and does not apply an explicit size or content-type limit in the route. Add a request/file size cap, validate the actual file type, and ensure the temporary file is removed in a `finally` block. The separate PDF endpoint already has a documented size cap.
4. **Do not expose a filesystem-writing operation as a public GET.** `app/api/generatemd/route.ts` writes generated Markdown to the project directory when called. If this endpoint is still needed, move generation to a build/admin tool or protect it and use a method appropriate for a state-changing operation. Confirm whether its input file exists in the deployed artifact.

### Additional hardening

- **Strengthen Content Security Policy.** `next.config.ts` currently sets `Content-Security-Policy: frame-ancestors 'self'`. That is useful for frame protection, but it does not set script, style, image, or connection source restrictions. Develop a tested CSP (consider report-only rollout first); account for inline scripts and the external services the site uses.
- **Confirm HSTS at the edge.** An HSTS header is not configured in the app's header list. Verify whether Vercel supplies it for the production domain; if not, configure it for HTTPS deployments.
- **Review wildcard CORS and public endpoint abuse controls.** Python handlers return `Access-Control-Allow-Origin: *`. This may be intentional for public APIs, but endpoints that consume AI quota, write data, or send messages should have explicit origin policy where appropriate, per-client rate limits, payload limits, and abuse monitoring. CORS by itself is not authentication.
- **Protect subscription creation and personal data.** The poem subscription API uses a high-entropy bearer token and checks for consent, but the reviewed route has no visible rate limit or verification step. Add abuse controls and document phone-number retention and deletion behavior.
- **Keep sensitive local files out of source control.** `.env.local` and `android.keystore` were not tracked at review time. Keep them ignored and verify repository history and deployment secret settings without exposing their contents.
- **Preserve positive controls already present.** The app sets `nosniff`, a referrer policy, frame protections, and a Permissions Policy. The Python poem path helpers perform containment checks, and PDF upload has size/page-related validation.

## 11. Fast-loading and web performance review

These are source-based opportunities, not measured performance results. No Lighthouse, WebPageTest, or production Core Web Vitals run was performed.

### Highest-impact candidates

1. **Reduce JavaScript pulled into the shared client shell.** `app/RootClientLayout.tsx` is a client component and statically imports shared UI including `PageDemo`, `ChatbotWindow`, `PwaInstallPrompt`, and font controls. In particular, `PwaInstallPrompt` is statically imported rather than dynamically loaded as the project rules describe. Lazy-load panels and prompts that are not needed for first paint; then verify the production route chunks.
2. **Trim global CSS.** `app/globals.css` is about 132 KB as source and is imported from the root layout. Audit unused styles and split feature-specific styles where practical. The source size is not the compressed transfer size, so validate with the production bundle and browser network tools.
3. **Avoid rescanning the full content corpus per request.** `app/api/shatakamu/route.ts` reads and parses Markdown files synchronously, including all collections for `key=all`. `app/api/agent/pick-poem/route.ts` scans the corpus and random-sorts it on each request. Precompute or cache an index and choose random entries without parsing every file for each request.
4. **Avoid an unnecessary self-request for poems.** `app/api/getpoems/route.ts` calls the deployed site's hard-coded production origin. Besides local/staging misrouting, this introduces an extra network hop. Use a single environment-aware backend path or a shared server-side data helper.
5. **Keep the general upload route bounded.** Buffering an unrestricted upload increases memory use and can slow or exhaust a serverless function. Enforce size/type limits before processing and consider streaming where supported.

### Other web performance considerations

- `sw.ts` uses `CacheFirst` for `.md` files, while the cache name uses a manually maintained version (`v7`). Content updates at the same URL can remain stale until the cache is invalidated. Add expiration/revalidation or a deployment-aware content revision and test the offline/update behavior.
- Most image rendering uses native `<img>` elements; only a small number of `next/image` usages were found. For large or above-the-fold images, measure transfer size, reserve dimensions to prevent layout shift, and use responsive/optimized delivery where it helps. Several existing images already use lazy loading.
- The demo-video component follows a good pattern: it lazy-loads the video on demand and uses `preload="none"`.
- Many feature pages are client components. Keep static framing and content server-rendered where feasible, and isolate interactivity into smaller client components.
- Measure mobile LCP, INP, and CLS in production or with representative throttled tests before choosing further optimizations. Source inspection alone cannot establish that the site is slow or fast.

## 12. Conclusion

The application has a substantial feature set and clear frontend feature groupings, but its backend and content layers span several parallel implementations. The most targeted first cleanup is the page-view API contract and Redis connection handling, followed by using one configurable Python API base URL. Broader Python module extraction should be incremental and supported by endpoint tests.

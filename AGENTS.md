<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:ratnalabala-project-rules -->
# Ratnalabala — Project-Wide Agent Rules

## Filesystem access in API routes
- NEVER use `path.join(process.cwd(), dynamicVar)` directly — this causes
  Turbopack to trace the entire project (100k+ files) and bloats the
  serverless bundle.
- All poem/content folders live under `content/`. Always scope filesystem
  reads as `path.join(process.cwd(), "content", folder)`.
- If a truly dynamic/unscoped path is unavoidable, wrap it explicitly:
  `path.join(/* turbopackIgnore: true */ process.cwd(), folder)` — and
  note in a comment why it's needed.

## TypeScript config
- This project is on TypeScript 5.9+ (bundled with Next 16.3). Do NOT
  reintroduce `baseUrl` in tsconfig.json — it was removed. Use `paths`
  with `"./"`-relative entries instead.

## API routes
- `/api/pageview`: POST should return the updated count in the same
  response. Never call POST then a separate GET for the same data —
  that's two blocking round-trips per page load.
- Redis client connections must guard against concurrent connect() calls
  (race condition causes "Socket already opened"). Use a shared
  connecting-promise pattern, not just a boolean `ready` flag.

## Client components / layout
- `app/RootClientLayout.tsx` wraps every route (Navbar, font controls,
  Footer, GoToTopButton, PwaInstallPrompt, the సహాయం button group). Keep
  anything added here lightweight — it ships on every single page.
- `PwaInstallPrompt` is lazy-loaded via `dynamic(..., { ssr: false })`.
  Follow the same pattern for any new component that isn't needed for
  first paint.
- Don't duplicate globally-rendered components (`Footer`, font controls,
  etc.) inside page-level or feature components — they already render
  once via `RootClientLayout`.

## Build/deploy
- Build tool: Turbopack (`next build`). Treat any new
  "Dynamic filesystem access" warning as a build-blocking issue to fix,
  not something to ignore.
- Serwist (PWA) does not support `next dev --turbopack` — this warning on
  dev is expected and safe to ignore; it does not affect production builds.
<!-- END:ratnalabala-project-rules -->

<!-- BEGIN:error-monitoring-rules -->
# Error Monitoring & Logging Rules

## Goal
Catch and log bugs/errors happening on the live (Vercel) site — not just
in local dev — so issues can be found and fixed without waiting for a
user to report them.

## Rules
1. Every API route must catch errors, not crash silently. Wrap route
   logic in try/catch; log with `console.error()` (Vercel captures this
   in function logs) and return a proper JSON error response with a
   status code.
2. Client-side errors need a boundary. Any page/component that can throw
   during render should be coverable by an `error.tsx` (Next.js App
   Router convention) so a crash shows a fallback UI, not a blank page.
3. Log with context, not just the error — include the route/key being
   processed, not just `console.error(error)`.
4. Don't log sensitive data — no API keys, tokens, full request bodies,
   or env variables in logs.
5. Check Vercel's Runtime Logs dashboard before assuming a fix worked.
6. New routes/components must include try/catch + console.error from
   day one, not added later as a patch.
<!-- END:error-monitoring-rules -->

<!-- BEGIN:poetry-collections-rules -->
# శతకముల (Poetry Collections) నియమాలు

## వర్తించే కలెక్షన్‌లు
Jandhyala, Sumati, SriKalahastheeswara, KrishnaSatakam, NarayanaSatakam,
Annamacharya, ShivanandaLahari, RamachandraPrabhu, YajnavalkyaSatakam,
DasarathiKaruNapaYonidhi, TeaShatakam

## నియమాలు
1. అన్ని ఫోల్డర్లు `content/` కింద ఉండాలి — ఇదే పేరుతో
   `POETRY_FOLDERS` (app/api/shatakamu/route.ts) మరియు
   `POETRY_COLLECTIONS` (types/poetry.ts) లో సరిపోలాలి (case-sensitive).
2. ప్రతి `.md` ఫైల్‌కు frontmatter‌లో `title` తప్పనిసరి.
3. తెలుగు టెక్స్ట్ ఉన్నట్టుగానే ఉంచాలి — అనువదించవద్దు.
4. కొత్త శతకం జోడించేటప్పుడు మూడు చోట్లా అప్‌డేట్ చేయాలి:
   `content/` ఫోల్డర్, `POETRY_FOLDERS`, `POETRY_COLLECTIONS`.
<!-- END:poetry-collections-rules -->

<!-- BEGIN:homepage-rules -->
# Homepage (app/page.tsx) Rules

## What it does
The site's root landing page, in two looks the reader picks in the navbar
(💬 చాట్ | ▦ క్లాసిక్, `app/components/ask/StyleToggle.tsx`, remembered in
this browser under `rb-site-style`; `?style=chat|classic` also works):
- **చాట్ (default):** an empty question box first ("ఏమి తెలుసుకోవాలనుకుంటున్నారు?",
  `RatnaChat`), then the tiles and sections of RatnalabalaHighlights without
  its hero (`hideHero`), then RatnalabalaBackground → MiraIntro. The font
  panel is hidden (still mounted) on this page only.
- **క్లాసిక్:** RatnalabalaHighlights with its hero → RatnalabalaBackground → MiraIntro.
`app/components/ask/HomeChoice.tsx` picks between the two.

## Rules
1. This file only composes sections — no logic here. No `useState`,
   `useEffect`, or data fetching directly in `page.tsx`. The chat/classic
   choice lives in `HomeChoice`.
2. Section order is intentional — the question box comes first in చాట్.
   Don't reorder without explicit instruction.
3. New sections get their own component file under `app/components/`.
4. Both looks must keep working: anything added to the home page shows in
   క్లాసిక్ and (unless it is the hero) in చాట్.
<!-- END:homepage-rules -->

<!-- BEGIN:ask-chat-rules -->
# అడగండి (chat) Rules
(lib/ask/*, app/components/ask/*, app/ask-index.json/route.ts)

1. **Answers come only from our own content**, shown as it is, with a link
   to the page. No LLM, no made-up text. If nothing matches, say
   "ఇది మన సైట్‌లో దొరకలేదు" and suggest nearby malas.
2. **Search runs in the browser.** Questions and chats never leave it
   (localStorage `rb-ask-chats-v1`, max 30 chats). No analytics on questions.
3. `/ask-index.json` is built once ("use cache"): శతకాలు from
   `POETRY_COLLECTIONS`, భావరత్నబాల (`content/chatbot`), సామెతలు, కథామాల,
   Ugadi108. Paths stay under `content/` (and `Ugadi108`). The browser adds
   the malas (`lib/malas.ts`) and the database poems (`/api/getpoems`
   poet 1 and 2) when they load.
4. `lib/ask/core.ts` has no imports so it can be tested in plain node.
   New Telugu stop words / endings go in its lists, not in the UI.
5. 🎤 uses the browser's speech recognition in `te-IN`; 🔊 only appears when
   the browser has a Telugu voice. Both need clear Telugu error messages.
6. UI text is Telugu; styles are `rb-ask-*` / `rb-style-toggle` classes in
   globals.css §18, no inline styles.
<!-- END:ask-chat-rules -->

<!-- BEGIN:poems-page-rules -->
# PoemsPage (app/poems/page.tsx) Rules

## What it does
Lets users pick a poetry collection from a dropdown, shows platform-wide
stats, then renders that collection's poems via `PoemListByKey`.

## Rules
1. `POETRY_COLLECTIONS` is the single source of truth for collection
   metadata (key, label, authors, totalPoems). Don't hardcode these
   values directly in this component.
2. Every `key` in `POETRY_COLLECTIONS` must exactly match a folder name
   under `content/` and an entry in `POETRY_FOLDERS`. Adding a collection
   requires updating all three places (see poetry-collections-rules).
3. `selected` must never be undefined — keep the `.find(...) ?? POETRY_COLLECTIONS[0]`
   fallback pattern for any similar lookups.
4. `displayTotalPoems` has a special case for `"Jandhyala"` (shows
   platform-wide total instead of its own count) — confirm this is
   intentional before changing it.
5. This page doesn't fetch poems directly — delegates to
   `<PoemListByKey apiKey={selected.key} .../>`. Don't duplicate fetch
   logic here.
6. Telugu UI text stays as-is.
7. Preserve the gradient title styling (`linear-gradient` +
   `WebkitBackgroundClip: "text"`) unless asked to change it.
<!-- END:poems-page-rules -->

<!-- BEGIN:footer-rules -->
# Footer Component Rules

## What it does
Shows on every page: site tagline, view counter, current date, load time,
and app/Next.js version info.

## Rules
1. Keep it lightweight — this component renders on every route. No heavy
   libraries, images, or animations.
2. One API call per piece of data — the view counter should POST once
   and get the updated count back in the same response.
3. Don't block page load — all data (views, load time, build info) loads
   *after* the page renders.
4. Fail silently — if an API call fails, show a placeholder like "…",
   never crash the page.
5. Telugu text stays as-is.
6. New info goes in the small strip at the bottom, styled like the
   existing chips — not as a new full-width line.
<!-- END:footer-rules -->

<!-- BEGIN:font-controls-rules -->
# FontControlsTelugu Component Rules

## What it does
Lets users pick a Telugu font and adjust font size, with a reset-to-default
button and a confirmation snackbar. Used wherever readers customize how
Telugu text displays.

## Simple rules for agents editing this file

1. **Don't duplicate global components here.** `Footer` etc. already
   render once via `RootClientLayout`. Never re-import or re-render them
   inside this component.

2. **Keep the font list intact.** `TELUGU_FONTS` is a curated, ordered
   list of 50+ fonts with Telugu labels. Don't reorder, rename, or remove
   entries unless explicitly asked — adding new fonts is fine, append them
   under a dated comment block like the existing "🆕 Newly Added" section.

3. **Respect device-based size bounds.** `getDeviceBounds()` gives
   different min/max font sizes for mobile vs desktop. Don't hardcode a
   single min/max — always go through this function.

4. **Font size changes are relative, not absolute.** Increase/decrease
   adjust by `0.2` and clamp with `Math.min`/`Math.max`. Keep this pattern
   for any new size-related controls.

5. **Reset must always restore known-good defaults.** `restoreDefaults()`
   sets font to `"Gurajada"` and size to `1.0` — these are the app's
   canonical defaults. Don't change them without explicit instruction.

6. **Telugu UI text stays as-is.** Don't translate or reword any Telugu
   labels, button text, or snackbar messages unless explicitly asked.

7. **This is a controlled component.** `fontFamily`/`fontSize` come in as
   props with their setters. Never add local state that duplicates or
   shadows them — always call `setFontFamily`/`setFontSize` from the
   parent.
<!-- END:font-controls-rules -->

<!-- BEGIN:featured-content-rules -->
# FeaturedContent
The homepage FeaturedContent component was removed (it was not rendered
anywhere). The home page shows today's poem through RatnalabalaHighlights
(`/api/getpoems?poet_id=1`). `/api/featured-content` stays because the
rotation agent (`agent/tools/pick_rotating_content.ts`) writes to it.
<!-- END:featured-content-rules -->

<!-- BEGIN:poem-rotation-module-rules -->
# Poem Rotation Module — Agent Rules
(app/api/featured-content/route.ts + agent/tools/pick_rotating_content.ts)

## ఇది ఏం చేస్తుంది
ప్రతి 5 నిమిషాలకు ఒక రాండమ్ పద్యాన్ని హోంపేజీలో చూపిస్తుంది.

## Data source
- పద్యాలు `content/<FolderName>/*.md` నుండి వస్తాయి.
- ఇప్పటికే ఉన్న `/api/shatakamu` logic ను తిరిగి వాడాలి, కొత్త
  డేటా సోర్స్ సృష్టించవద్దు.

## నియమాలు
1. ఏ శతకం నుండైనా ఎంపిక చేయాలి — ప్రత్యేకంగా చెప్పనంత వరకు ఒకే
   కలెక్షన్‌కి పరిమితం చేయవద్దు.
2. వెంటవెంటనే అదే పద్యం రిపీట్ కాకూడదు — చివరిగా చూపించిన పద్యం ID
   ఎక్స్‌క్లూడ్ చేయాలి.
3. డిఫాల్ట్‌గా client-side (`setInterval`) తో మొదలుపెట్టాలి —
   సైట్‌లో ఇప్పటికే ఉన్న pattern (Footer కూడా client-side).
4. `/api/featured-content` తప్పనిసరిగా try/catch వాడాలి, ఎర్రర్ వస్తే
   fallback పద్యం చూపించాలి.
5. టైమర్ క్లీనప్ తప్పనిసరి — `useEffect` లో `setInterval` వాడితే
   `clearInterval` తో cleanup చేయాలి.
6. పద్యం మారుతున్నప్పుడు fade transition వాడాలి, అకస్మాత్తుగా
   content మాయం కాకూడదు.
7. తెలుగు పద్య టెక్స్ట్ ఉన్నట్టుగానే చూపించాలి.

## చేయకూడనివి
- మాన్యువల్‌గా పద్యం ఎంచుకునే admin panel కట్టవద్దు (అడగనంత వరకు).
- ఏ పద్యం ఎప్పుడు చూపారో database లో save చేయవద్దు (అడగనంత వరకు).
- ఇప్పటికే ఉన్న `/api/shatakamu` logic ను duplicate చేయవద్దు.
<!-- END:poem-rotation-module-rules -->
<!-- BEGIN:tithulu-rules -->
# మన తిథులు (/tithulu) నియమాలు
1. పుట్టినరోజు, పెళ్ళిరోజు, పెద్దల స్మరణ, ఇతర శుభదినాలు — తెలుగు తిథి ప్రకారం ఏటా తేదీలు.
   Page: `app/tithulu/page.tsx` → `app/components/TithuluMala.tsx`. Menu: `lib/malas.ts` (సాహిత్యం గుంపు).
2. లెక్కలు `lib/tithulu/panchang.ts` (వాజసనేయీ సంధ్యావందనం పంచాంగం నుంచి తీసుకున్న engine),
   `lib/tithulu/tithulu.ts` (ఉదయ / అపరాహ్ణ నియమాలు, అధిక మాసం వదిలి నిజ మాసం). రెండు repos లో ఒకేలా ఉంచండి.
3. అన్నీ పరికరంలోనే: localStorage `rb-tithulu-v1` (జాబితా), `rb-tithulu-loc` (ఊరు). Server / analytics కి ఏమీ పంపకూడదు.
4. Prerender లో `new Date()` వాడకూడదు (cacheComponents) — ఈ సంవత్సరం useEffect లోనే.
5. Styles `rb-tithi-*` — globals.css §19, inline styles లేవు. నొక్కే ప్రతిదీ ≥ 44px.
<!-- END:tithulu-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

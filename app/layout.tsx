import "./globals.css";
import RootClientLayout from "./RootClientLayout";
import YuktaiStyleRegistry from "@/app/components/YuktaiStyleRegistry";
// Must match the real file name exactly (Vercel builds on Linux = case-sensitive)
import OfflineBanner from "@/app/components/Offlinebanner";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
// భావాలమాల AI (AI SDK RSC) — createAI provider. PoemCard 7 పేజీల్లో ఉంటుంది,
// కాబట్టి provider అన్ని పేజీలను చుట్టాలి. ఇది server component.
import { PoemAI } from "@/app/components/poemAI";

const SITE_URL = "https://ratnalabala.vercel.app";

/* Google Analytics 4 — Measurement ID (stream: ratnalabala) */
const GA_ID = "G-WB8WHN3KRC";

const SITE_NAME = "రత్నాలబాల – జ్ఞానమాల";
const SITE_DESCRIPTION =
  "AI ఆధారిత తెలుగు జ్ఞానమాల | పద్యాలు, కథలు, అక్షరాలు, చిత్రాలు & సంస్కృతి";

export const instant = false;

// Browser chrome colour (Android address bar, iOS status bar).
// Matches the forest-green Navbar (--secondary in globals.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1a3d2b" },
    { media: "(prefers-color-scheme: dark)", color: "#6bbd93" },
  ],

  // Full iPhone screen; components add env(safe-area-inset-*) padding.
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  manifest: "/manifest.json",

  // Link previews on WhatsApp, LinkedIn, Facebook, etc.
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    images: ["/icons/icon-512x512.png"],
    locale: "te_IN",
    type: "website",
  },

  // Installed iPhone app (no startupImage: iOS ignores ones that
  // don't exactly match the screen size).
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },

  other: {
    "msapplication-TileColor": "#1a3d2b",
    "msapplication-TileImage": "/icons/icon-192x192.png",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce");
  if (!nonce) throw new Error("Missing request CSP nonce.");

  return (
    // suppressHydrationWarning: the theme script below sets data-theme
    // before React loads, avoiding a hydration mismatch.
    <html lang="te" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* Apply saved light/dark theme before first paint */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try {
              var t = localStorage.getItem('theme');
              if (t === 'light' || t === 'dark') {
                document.documentElement.setAttribute('data-theme', t);
              }
            } catch (e) {}`,
          }}
        />

        {/* Catch Chrome's install event as early as possible. It often
            fires before React has loaded, and a listener added later in
            PwaInstallPrompt would miss it, so the button could never
            install in one tap. Stored on window for the component. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt', function (e) {
              e.preventDefault();
              window.__installPrompt = e;
              window.dispatchEvent(new Event('installpromptready'));
            });`,
          }}
        />
      </head>

      <body>
        {/* Navbar, page content, WebMCP registration, the సహాయం button and
            the yuktai tools (always in the opposite corner) — all in RootClientLayout */}
        {/* YuktAI UI: component styles go out with the server HTML */}
        <YuktaiStyleRegistry nonce={nonce}>
          <PoemAI>
            <RootClientLayout>{children}</RootClientLayout>
          </PoemAI>

          {/* One offline banner for every page */}
          <OfflineBanner />
        </YuktaiStyleRegistry>

        <Analytics />
        <SpeedInsights />

        {/* Google Analytics — loads after the page is ready, so the site doesn't slow down */}
        <Script nonce={nonce} src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="google-analytics" nonce={nonce} strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}');`}
        </Script>
      </body>
    </html>
  );
}
import { NAV_COLOR_BOOT } from "@/lib/navColorBoot";
import "./globals.css";
import RootClientLayout from "./RootClientLayout";
import YuktaiStyleRegistry from "@/app/components/YuktaiStyleRegistry";
// Must match the real file name exactly (Vercel builds on Linux = case-sensitive)
import OfflineBanner from "@/app/components/Offlinebanner";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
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

// Browser chrome colour (Android address bar, iOS status bar).
// Matches the top of the page (BrandBanner background), per Web Interface Guidelines.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff6dc" },
    { media: "(prefers-color-scheme: dark)", color: "#1a2333" },
  ],

  // Full iPhone screen; components add env(safe-area-inset-*) padding.
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  manifest: "/manifest.json",
  // రత్నాలబాల పుస్తకం బొమ్మ — tab, ఫోన్ హోమ్ స్క్రీన్, PWA అన్నింటిలో ఇదే
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },

  // Link previews on WhatsApp, LinkedIn, Facebook, etc.
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    images: ["/icons/icon-512.png"],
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
    "msapplication-TileColor": "#173d6e",
    "msapplication-TileImage": "/icons/icon-192.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: the theme script below sets data-theme
    // before React loads, avoiding a hydration mismatch.
    <html lang="te" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* Apply saved light/dark theme before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              var t = localStorage.getItem('theme');
              if (t === 'light' || t === 'dark') {
                document.documentElement.setAttribute('data-theme', t);
              }
            } catch (e) {}`,
          }}
        />

        {/* మెనూ రంగు (పాఠకుడు ఎంచుకున్నది) — మొదటి paint కి ముందే (lib/navColor.ts) */}
        <script dangerouslySetInnerHTML={{ __html: NAV_COLOR_BOOT }} />

        {/* Catch Chrome's install event as early as possible. It often
            fires before React has loaded, and a listener added later in
            PwaInstallPrompt would miss it, so the button could never
            install in one tap. Stored on window for the component. */}
        <script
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
        <YuktaiStyleRegistry>
          <PoemAI>
            <RootClientLayout>{children}</RootClientLayout>
          </PoemAI>

          {/* One offline banner for every page */}
          <OfflineBanner />
        </YuktaiStyleRegistry>

        <Analytics />
        <SpeedInsights />

        {/* Google Analytics — loads after the page is ready, so the site doesn't slow down */}
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}');`}
        </Script>
      </body>
    </html>
  );
}
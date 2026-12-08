// playwright.config.ts — place at PROJECT ROOT
import { defineConfig, devices } from "@playwright/test";

const isTestingProd = !!process.env.TEST_BASE_URL;

export default defineConfig({
  testDir: "./app/tests",
  timeout: 30000,
  retries: 1,
  // CI లో వరుస + html రిపోర్ట్; మన కంప్యూటర్‌లో html మాత్రమే
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "html",
  fullyParallel: true,

  use: {
    baseURL: process.env.TEST_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // వేరే Chrome వాడాలంటే (ఉదా: offline యంత్రం): PW_CHROMIUM_PATH=/path/to/chrome
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },

  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],

  // Only spin up a local dev server when NOT testing production —
  // no point starting `npm run dev` if we're hitting the live site.
  webServer: isTestingProd
    ? undefined
    : [
        // RB_API_EMULATOR ఉంటే: Python API బదులు emulate (vercel-labs) — అక్షరాల డేటాతో అన్ని పరీక్షలు
        ...(process.env.RB_API_EMULATOR
          ? [
              {
                command: "node tests/emulate/ratnalabala-api.mjs",
                url: `${process.env.RB_API_EMULATOR}/api/main?endpoint=fonts`,
                reuseExistingServer: true,
                timeout: 30000,
              },
            ]
          : []),
        {
          // CI: ముందే build చేసి next start (వేగం, Vercel లాగే); మన కంప్యూటర్‌లో dev server
          command: process.env.CI ? "npx next start -p 3000" : "npm run dev",
          url: "http://localhost:3000",
          reuseExistingServer: true,
          timeout: 120000,
        },
      ],
});
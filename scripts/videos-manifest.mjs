// ─────────────────────────────────────────────────────────────────────────────
// After `webreel record`: makes small JPG posters from webreel's PNG thumbnails and
// writes public/videos/manifest.json, which app/components/PageDemo.tsx reads to show
// "చూసి నేర్చుకోండి" only on pages that have a video.
// Run: node scripts/videos-manifest.mjs   (needs ffmpeg for the posters; without it the PNG is kept)
// ─────────────────────────────────────────────────────────────────────────────
import { readdirSync, statSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const dir = path.join(process.cwd(), "public", "videos");
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const videos = {};

for (const f of readdirSync(dir).filter((x) => x.endsWith(".webm")).sort()) {
  const slug = f.replace(/\.webm$/, "");
  const png = path.join(dir, `${slug}.png`);
  const jpg = path.join(dir, `${slug}.jpg`);
  let poster;
  if (existsSync(png)) {
    try {
      execFileSync(ffmpeg, ["-v", "error", "-y", "-i", png, "-vf", "scale=800:-1", "-q:v", "6", jpg]);
      unlinkSync(png);
    } catch {
      /* no ffmpeg: keep the PNG */
    }
  }
  if (existsSync(jpg)) poster = `/videos/${slug}.jpg`;
  else if (existsSync(png)) poster = `/videos/${slug}.png`;
  videos[slug] = { file: `/videos/${f}`, ...(poster ? { poster } : {}) };
  console.log(`${slug.padEnd(18)} ${(statSync(path.join(dir, f)).size / 1024).toFixed(0)} KB`);
}

writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ videos }, null, 2) + "\n");
console.log(`manifest.json: ${Object.keys(videos).length} videos`);

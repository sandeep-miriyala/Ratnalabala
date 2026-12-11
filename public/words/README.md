# public/words — పదాల కార్టూన్లు

ఫైల్ పేరు = తెలుగు పదం: `అమ్మ.webp`, `ఆవు.webp` (512×512 WebP).
ఫైల్ ఉంటే ముఖ పేజీ పాఠం, WhatsApp పోస్టర్, **బొమ్మల గ్యాలరీ (ముంగిలి పట్టీ, ఆట)** తనంతట అదే చూపిస్తాయి
(`scripts/auto-assets.mjs` ప్రతి కొత్త బొమ్మను `CarttonByLetter/<పదం>.png` + thumb + index.json లోకి చేరుస్తుంది); లేకపోతే పాత వాచకం బొమ్మ (ఉంటే), లేదా పదం మాత్రమే.

## తయారీ (ఒక్కసారి, ఉచితం)
బొమ్మలు **Cloudflare Workers AI** (FLUX-1-schnell) తో, `docs/word-cartoons.md` prompts తో తయారవుతాయి.
users click చేసినప్పుడు కాదు — మీరు నడిపి, చూసి, ఆమోదించినవే site లోకి వెళ్తాయి.

1. dash.cloudflare.com లో ఉచిత account → Account ID కాపీ.
2. My Profile → API Tokens → Create Token → "Workers AI" template → token కాపీ.
3. GitHub repo → Settings → Secrets and variables → Actions → New secret:
   `CF_ACCOUNT_ID`, `CF_API_TOKEN` (మీరే టైప్ చేయండి; ఎవరికీ పంపకండి).
4. Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests" ✔.
5. Actions → **Word pictures** → Run workflow (count 20).
6. వచ్చిన Pull Request → Files changed లో బొమ్మలు చూడండి → బాగోలేనివి Delete file → Merge.
7. రోజూ మళ్ళీ నడపండి — ఉన్న బొమ్మలు దాటవేస్తుంది, కొత్తవి మాత్రమే.

బాగోలేని ఒక బొమ్మ మార్చడానికి: Run workflow → words = `ఆవు`, redo ✔.

మీ computer లో కూడా నడపవచ్చు: `node scripts/make-word-pictures.mjs` (CF_ACCOUNT_ID, CF_API_TOKEN environment లో).

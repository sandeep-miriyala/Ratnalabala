# Admin dashboard

`/admin` (పేజీ కింద "Admin" link). ఐదు tabs: **Overview** · **People** · **Pictures** · **Writings** · **More**.

## ప్రవేశం
- Password: `ADMIN_USERNAME` / `ADMIN_INITIAL_PASSWORD` (Vercel). "30 రోజులు గుర్తుంచు" టిక్ చేస్తే ఆ పరికరంలో 30 రోజులు.
- Google: Vercel లో `ADMIN_GOOGLE_EMAILS` = మీ Gmail (కామాతో ఎక్కువ). ఆ Gmail తో ప్రవేశిస్తే dashboard 30 రోజులు తెరిచి ఉంటుంది.

## AI (Groq — `GROQ_API_KEY` ఇప్పటికే ఉంది)
- **హెచ్చరికలు**: AI లేకుండా, లెక్కలతో — చూపులు 30%+ తగ్గితే/పెరిగితే, విఫలమైన చర్యలు 5%+, ఈ రోజు సగటులో 40% కంటే తక్కువ, బొమ్మలు ఆగితే.
- **Summary / Ask**: dashboard అంకెలు మాత్రమే AI కి (పేర్లు, email లు, session id లు ఎప్పుడూ వెళ్ళవు).
- **Picture AI check**: పంపిన బొమ్మ ఆ పదానికి సరిపోతుందా, పిల్లలకు తగినదా. Vision model: `GROQ_VISION_MODEL` (default `meta-llama/llama-4-scout-17b-16e-instruct`); Groq లో ఆ మోడల్ మారితే ఇక్కడ పేరు మార్చండి.
- ఐచ్ఛికం: `ADMIN_AI_MODEL` (default: `GROQ_CHAT_MODEL`).

## Writings (పాఠకుల రచనలు)
- Google తో ప్రవేశించిన వారు పుస్తకమాల → **పంపండి** లో వ్యాసం / కథ / కవిత / పుస్తకం పంపుతారు (పాఠం, లేదా PDF / Word ఫైల్ — అక్షరాలు తనంతట తానే పెట్టెలోకి). రోజుకు 5.
- **Writings** tab: Read & review → పాఠం / శీర్షిక సరిచేయవచ్చు → **Approve** (వెంటనే పుస్తకమాల → రచనలు లో, మొత్తం వినడంతో) / **Reject** (రచయితకు note) / **AI check** (తెలుగులో ఉందా, అందరికీ తగినదా, సారాంశం) / **Delete**.
- రచయిత తన "నా పేజీ"లో status, మీ note చూస్తాడు. ఆమోదించినవి admin మాత్రమే తీయగలరు.
- Table: `app_user_writings` (DatabaseScripts/07_user_writings.sql) — తనంతట తానే తయారవుతుంది.

## రోజువారీ సారాంశం (email)
`.github/workflows/admin-digest.yml` — ప్రతి రోజు 8:13 IST. ఆగిన రచనలు / బొమ్మలు ఉన్నా, site / database పనిచేయకపోయినా మాత్రమే పంపుతుంది.
- GitHub secret `CRON_SECRET` (Vercel లో ఉన్న అదే విలువ) తప్పనిసరి.
- Email కావాలంటే: resend.com (ఉచితం) → API key → GitHub secrets `RESEND_API_KEY`, `ADMIN_EMAIL`. లేకపోతే repo లో "రోజువారీ admin సారాంశం" issue లో comment + మీ పేరు → GitHub email పంపుతుంది (లెక్కలు మాత్రమే, శీర్షికలు కాదు).
- పరీక్ష: Actions → Admin daily digest → Run workflow → "ఏమీ లేకపోయినా పంపు" టిక్.

## Database backup
`docs/backup.md` చూడండి (వారానికి ఒకసారి, gpg తాళంతో).

## Code
`app/admin/page.tsx` (TanStack Query), `app/admin/DataTable.tsx` (TanStack Table: search, sort, pages, CSV), `api/_admin_ai.py`, `api/_writings.py`.

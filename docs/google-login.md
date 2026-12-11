# Google తో ప్రవేశం (ఐచ్ఛికం) — ఏర్పాటు

పాఠకులకు ప్రవేశం **ఐచ్ఛికం**: లాగిన్ లేకుండానే site మొత్తం పనిచేస్తుంది.
ప్రవేశించిన వారు database లో నమోదవుతారు (admin dashboard → "Google sign-ins").

## ఒక్కసారి చేయాల్సింది (ఉచితం)

1. **Google Cloud Console** → APIs & Services → **OAuth consent screen**
   - User type: External · App name: రత్నాలబాల · Support email: మీ Gmail
   - Scopes: `openid`, `email`, `profile` (ఇవి మాత్రమే)
   - Publish app (Testing లో ఉంటే మీరు చేర్చిన test users మాత్రమే ప్రవేశించగలరు)
2. **Credentials** → Create credentials → **OAuth client ID** → Web application
   - Authorized redirect URI: `https://ratnalabala.vercel.app/api/auth/google`
   - (వేరే domain ఉంటే అది కూడా: `https://<domain>/api/auth/google`)
3. **Vercel** → Project → Settings → Environment Variables (మీరే టైప్ చేయండి):
   - `GOOGLE_CLIENT_ID` = పై Client ID (`…apps.googleusercontent.com`)
   - `ADMIN_GOOGLE_EMAILS` = (ఐచ్ఛికం) admin గా ప్రవేశించే Gmail, కామాతో
4. Redeploy. పైన పట్టీలో వ్యక్తి గుర్తు (desktop), మెనూలో "Google తో ప్రవేశించండి" (ఫోన్) కనిపిస్తాయి.

Client **secret** అక్కర్లేదు (id_token + form_post దారి). `GOOGLE_CLIENT_ID` లేకపోతే బటన్ కనిపించదు.

## Database

`app_users`, `app_user_logins`, `app_user_sessions` — మొదటి ప్రవేశంలో తనంతట తానే తయారవుతాయి
(`DatabaseScripts/06_google_users.sql` లోనూ ఉన్నాయి).

| నమోదు చేసేది | నమోదు చేయనిది |
|---|---|
| Google మొదటి పేరు, ఇంటి పేరు, email, బొమ్మ link, మొదటి / చివరి ప్రవేశం, ఎన్నిసార్లు, పరికరం రకం; నా పేజీలో వాడుకరి ఇస్తే: ఫోటో, settings, పంపిన బొమ్మలు | password, ఫోన్ నంబర్, IP, చదివిన పేజీలు |

వాడుకరి "నా ఖాతా తొలగించు" నొక్కితే అన్నీ పూర్తిగా తొలగుతాయి.

## ఎలా పనిచేస్తుంది

`/api/auth/google/start` → Google → `/api/auth/google` (POST id_token) → state, nonce సరిచూసి,
Google tokeninfo తో token నిజమో తెలుసుకుని → database → HttpOnly cookie (30 రోజులు) → అదే పేజీకి తిరిగి.
Popup లేదు, బయటి script లేదు: Android యాప్ (APK) లోనూ, COOP/COEP headers తోనూ పనిచేస్తుంది.
Code: `api/_users.py`, `lib/useUser.ts`, `app/components/UserButton.tsx`.

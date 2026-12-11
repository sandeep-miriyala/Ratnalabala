# Database backup (వారానికి ఒకసారి)

`.github/workflows/db-backup.yml` — ప్రతి ఆదివారం ఉదయం 3:17 (IST). Actions → **Database backup** → Run workflow తో ఎప్పుడైనా.

## ఒక్కసారి చేయాల్సింది
GitHub → Settings → Secrets and variables → Actions → New repository secret (మీరే టైప్ చేయండి):

| Secret | విలువ |
|---|---|
| `NEON_DATABASE_URL` | Vercel లో ఉన్న అదే connection string |
| `BACKUP_PASSPHRASE` | పొడవైన రహస్య మాట. **భద్రంగా రాసుకోండి** — ఇది లేకపోతే backup తెరవలేరు |

## ఎక్కడ ఉంటుంది
ఆ run → **Artifacts** → `ratnalabala-db-<తేదీ>` (90 రోజులు). లోపల `ratnalabala-<తేదీ>.dump.gpg` — AES256 తాళం.
repo public కాబట్టి తాళం లేకుండా ఎప్పుడూ upload చేయము.

## తిరిగి పెట్టడం (restore)
Neon లో కొత్త (ఖాళీ) database / branch చేసి, దాని connection string తో:

```
gpg -d ratnalabala-2026-12-13.dump.gpg > ratnalabala.dump
pg_restore --no-owner --no-acl -d "<కొత్త database url>" ratnalabala.dump
```

ఒక్క table మాత్రమే: `pg_restore --no-owner --no-acl -t app_user_writings -d "<url>" ratnalabala.dump`

Windows: Git for Windows లో `gpg` ఉంటుంది; `pg_restore` కోసం PostgreSQL client (Neon ఉన్న version, ఉదా. 17).

# White-label guide

This is a brand-neutral copy of the strategy-backtesting app. It ships with a
placeholder brand, **Acme Lab**, on **example.com**.

## Per deployment (no code changes)

| Where | Setting | What it controls |
|---|---|---|
| backend `.env` | `APP_NAME` | API docs title, password-reset email subject |
| backend `.env` | `FRONTEND_URL` | where Google SSO and reset links send users; auth cookie domain |
| backend `.env` | `GOOGLE_REDIRECT_URI` | OAuth callback (register it in the client's own Google OAuth app) |
| backend `.env` | `MAIL_*` | sender of password-reset email |
| frontend `.env.local` | `NEXT_PUBLIC_BRAND_NAME`, `_TAGLINE` | page title, login copy |
| frontend `.env.local` | `NEXT_PUBLIC_BRAND_LOGO` | header logo path |
| frontend `.env.local` | `NEXT_PUBLIC_TERMS_URL`, `_PRIVACY_URL` | footer links on login |
| frontend `.env.local` | `NEXT_PUBLIC_API_URL` | backend root (every API call goes through `src/config/brand.ts`) |
| frontend `.env.local` | `NEXT_PUBLIC_COOKIE_DOMAIN` | parent domain cleared on SSO logout |

## Once per client (files)

1. `python3 scripts/rebrand.py --product "..." --slug ... --domain ...` to
   change the defaults in code and docs.
2. Replace artwork:
   - `frontend/public/images/header/logo.svg` (header logo, about 80×20)
   - `frontend/src/app/icon.svg` (favicon)
3. Brand colour: the accent `#7828C8` (HeroUI "secondary" purple) is hard-coded
   across components. Search-and-replace it, or move it into `tailwind.config.ts`.

## Not covered

- Infra: hosting, DNS, the Google OAuth app, SMTP account, S3 bucket.
- The sample data files (`backend/*.xlsx`, `qqq_2000_2025.csv`) are model output and market data, not brand content.
- `backend/server/app/main_tool/utils/` holds the original Colab research scripts;
  they are not on the API path.

## Changes from the source repos

- Python package `Velo/` renamed to `server/` (run `uvicorn server.app.main:app`).
- All hard-coded hosts removed from the frontend (≈50 call sites) and backend;
  they now come from config.
- Removed: original logo and favicon, editor lock files, a scratch script with a
  personal path, links to private Colab notebooks, and a GCP service-account filename.
- `velo_db-users_script.py` renamed to `export_users.py`.

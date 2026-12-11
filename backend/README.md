# Acme Lab — backend

FastAPI service for recipe (strategy) configuration, model training and backtesting.

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # fill in values
alembic upgrade head
uvicorn server.app.main:app --reload
```

Branding is controlled by `APP_NAME`, `FRONTEND_URL`, `BACKEND_URL` and
`GOOGLE_REDIRECT_URI` in `.env`. See ../BRANDING.md.

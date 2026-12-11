# Acme Lab — ML Strategy Backtester

**Acme Lab** lets you design a trading strategy as a **recipe**, train machine-learning
models to predict price moves, and test the strategy honestly with
**walk-forward, out-of-sample backtesting**. The results are compared against
buy-and-hold. It needs no code: the whole pipeline is configured in the browser
and runs on the backend.

```
Market data (yfinance) → technical indicators → target → walk-forward splits
   → scaling → optional PCA → train models → probability threshold → signals
   → backtest vs buy-and-hold → metrics + SHAP feature importance
```

---

## AI and ML features

### Models

Choose any combination per recipe. Hyperparameters can be tuned within
validated ranges, or left at the defaults.

| Family | Models |
|---|---|
| Gradient boosting | **XGBoost**, **LightGBM**, **CatBoost**, scikit-learn Gradient Boosting |
| Classic ML | **Random Forest**, **Support Vector Machine**, **Logistic Regression** |
| Deep learning | **LSTM** (TensorFlow/Keras: stacked layers, dropout and recurrent dropout, configurable timesteps) |

Each model predicts the **probability** that the price is higher after the
prediction horizon. A configurable **probability threshold** turns that into
buy/no-buy signals.

### Features (inputs to the models)

- **Technical indicators** computed per ticker with `pandas-ta`: SMA, EMA, WMA,
  RSI, MACD, PPO, momentum, rate of change, stochastic, Williams %R, ADX, ATR,
  standard deviation, and the accumulation/distribution oscillator. Each has
  configurable periods.
- **Raw OHLCV** price and volume columns, optionally.
- **Horizon handling**: data can be aggregated over the prediction horizon or
  sampled every nth bar, so the features and the target line up in time.
- Features are validated before a run (`feature_validation`).

### Preprocessing

- **Scaling**: min-max, z-score (standard) or robust scaling, fitted on the
  training window only.
- **Dimensionality reduction**: optional **PCA**, either linear or kernel,
  chosen by explained variance or a fixed number of components.

### Walk-forward validation

The most important part, because it prevents look-ahead bias. Each ticker's
history is split into rolling **in-sample** (training) and **out-of-sample**
(testing) windows. Every model is retrained at each step and only ever
predicts data it has not seen. In-sample and out-of-sample results are
reported side by side, so overfitting is easy to spot.

### Evaluation

| Kind | Metrics |
|---|---|
| Classification (in-sample and out-of-sample) | Accuracy, Precision, Recall, F1, AUC-ROC |
| Trading | Return, profit, maximum drawdown, annualised Sharpe ratio, each **compared with buy-and-hold** |
| Explainability | **SHAP** feature importance per model (optional, because it is slow) |

Backtests can use **fixed** or **compounded** position sizing, with a trading
fee per trade, an initial investment, and an annual risk-free rate for the Sharpe ratio.

### Run-time estimate

Before you run, the API estimates the run time from the number of tickers,
the number of models and the date range (`recipe_estimate`), so heavy recipes don't surprise anyone.

---

## Product features

- **Recipes**: create, edit, duplicate and export strategy configurations
  (tickers, date range, horizon, indicators, models, hyperparameters,
  backtest settings).
- **Results**: per ticker, per model and per walk-forward iteration, with
  tables and ECharts charts. Includes a backtest detail view.
- **Accounts**: email and password sign-up and login, Google sign-in,
  password reset by email, JWT access and refresh tokens, and user roles with admin routes.
- **Admin**: user management and a user-export job to S3 (`backend/export_users.py`).

---

## Tech stack

| Layer | Technology |
|---|---|
| ML and data | **scikit-learn**, **XGBoost**, **LightGBM**, **CatBoost**, **TensorFlow/Keras** (LSTM), **SHAP**, pandas, NumPy, SciPy, **pandas-ta**, **yfinance**, exchange and market calendars, Numba |
| Backend | Python, **FastAPI**, Pydantic, Uvicorn |
| Database | **PostgreSQL** (async SQLAlchemy with asyncpg), **Alembic** migrations |
| Auth and mail | python-jose (JWT), passlib/bcrypt, fastapi-sso (Google), fastapi-mail |
| Frontend | **Next.js 15**, **React 19**, TypeScript, **HeroUI**, Tailwind CSS, **ECharts**, SWR, Zustand, axios, framer-motion |
| Storage | AWS S3 (user export) |

```
backend/
  server/app/api/endpoints/   recipes, models, hyperparameter ranges, feature validation,
                              backtest results, estimate, auth, admin
  server/app/main_tool/
    new_utils/                orchestration: model_training, validation, result shaping
    utils/                    pipeline steps: data fetch, indicators, target, walk-forward,
                              scaling, PCA, model runners, LSTM builder, backtest, SHAP
  server/app/database/        SQLAlchemy models (users, SSO users, recipes, feature config)
  alembic/                    migrations
frontend/
  src/app/                    login, sign-up, recipes, create-recipe, existing-recipe, results
  src/components/             HeroUI components, backtest modal, charts, layout
  src/config/brand.ts         every brand value and the API base URL
```

---

## Running locally

```bash
# backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # database, JWT secrets, Google OAuth, mail
alembic upgrade head
uvicorn server.app.main:app --reload

# frontend
cd frontend
npm install
cp .env.example .env.local        # NEXT_PUBLIC_API_URL, brand values
npm run dev
```

The ML dependencies (TensorFlow, CatBoost, LightGBM, XGBoost) are large. Use
Python 3.10–3.12 and expect a long first install.

| Backend `.env` | Purpose |
|---|---|
| `SQLALCHEMY_DATABASE_URL`, `POSTGRES_*` | Database |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `SECRET_KEY`, `ALGORITHM` | Auth tokens |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google sign-in |
| `MAIL_*` | Password-reset email |
| `APP_NAME`, `FRONTEND_URL`, `BACKEND_URL` | Branding and redirects |
| `S3_BUCKET_NAME`, `AWS_REGION` | User export |

---

## White-labelling

Ships with the placeholder brand **Acme Lab** on `example.com`. Brand values are
settings (`APP_NAME` on the backend, `NEXT_PUBLIC_BRAND_*` on the frontend), so
most of the rebrand needs no code. See [BRANDING.md](BRANDING.md).

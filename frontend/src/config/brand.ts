/**
 * White-label branding. Every brand-specific value lives here.
 * Per-deployment values come from NEXT_PUBLIC_* env vars (see .env.example);
 * the defaults are the "Acme" placeholder brand.
 */
export const BRAND = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Acme Lab",
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "AI-driven strategy backtesting",
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO ?? "/images/header/logo.svg",
  termsUrl: process.env.NEXT_PUBLIC_TERMS_URL ?? "#",
  privacyUrl: process.env.NEXT_PUBLIC_PRIVACY_URL ?? "#",
};

/** Backend root, e.g. https://app.example.com/api (no trailing slash). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://app.example.com/api").replace(/\/$/, "");

/** Parent domain for auth cookies, e.g. ".example.com". Empty = host-only cookies. */
export const COOKIE_DOMAIN = process.env.NEXT_PUBLIC_COOKIE_DOMAIN ?? "";

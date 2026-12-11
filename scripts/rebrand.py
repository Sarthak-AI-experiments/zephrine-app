"""Swap the placeholder brand (Acme Lab / example.com) for a client's brand.

Most branding is runtime config (backend .env, frontend NEXT_PUBLIC_* vars), so
this only rewrites the *defaults* baked into the code, docs and placeholder logo:

    python3 scripts/rebrand.py --product "Nimbus Quant" --wordmark NIMBUS \
        --slug nimbus-quant --domain nimbus.io [--dry-run]

Placeholder -> flag:
    "Acme Lab"     -> --product   (app name: page title, login copy, emails, API title)
    "ACME"         -> --wordmark  (text in the placeholder logo.svg)
    "Acme"         -> --product   (any remaining prose)
    "acme-lab" / "acme_lab" -> --slug (package name, DB name, bucket)
    "example.com"  -> --domain    (app., api., mail hosts)

Logo/favicon images: replace frontend/public/images/header/logo.svg and
frontend/src/app/icon.svg with the client's artwork (see BRANDING.md).
"""
import argparse, os, re

SKIP_DIRS = {".git", "node_modules", ".next", "venv", ".venv", "__pycache__", "out"}
TEXT_EXT = {".py", ".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".css", ".svg", ".ini", ".sh", ".example", ".mako", ""}
SELF = os.path.abspath(__file__)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--product", required=True)
    ap.add_argument("--wordmark")
    ap.add_argument("--slug", required=True)
    ap.add_argument("--domain", required=True)
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(SELF)))
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", a.slug):
        ap.error("--slug must be lowercase letters, digits and dashes")
    pairs = [
        ("Acme Lab", a.product),
        ("ACME", a.wordmark or a.product.split()[0].upper()),
        ("acme-lab", a.slug),
        ("acme_lab", a.slug.replace("-", "_")),
        ("Acme", a.product),
        ("example.com", a.domain),
    ]
    changed = 0
    for dirpath, dirs, files in os.walk(a.root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            path = os.path.join(dirpath, name)
            if os.path.abspath(path) == SELF or os.path.splitext(name)[1] not in TEXT_EXT:
                continue
            if name in ("BRANDING.md",):
                continue
            try:
                with open(path, encoding="utf-8") as f:
                    text = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            new = text
            for old, rep in pairs:
                new = new.replace(old, rep)
            if new != text:
                changed += 1
                print(("would change " if a.dry_run else "changed ") + os.path.relpath(path, a.root))
                if not a.dry_run:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(new)
    print(f"{changed} file(s) {'would change' if a.dry_run else 'changed'}")


if __name__ == "__main__":
    main()

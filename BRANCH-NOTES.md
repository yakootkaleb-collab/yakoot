# YAKOOT STORE mobile branch notes

This package is based on the original `yakoot-main.zip` storefront source.
The existing React storefront files (`src/main.jsx`, `src/style.css`, `index.html`, SQL schema) are preserved unchanged.
Only the package scripts/dependencies and Capacitor configuration/setup files are added for native packaging.

## Safety
- Upload/commit this package ONLY to the GitHub branch `mobile-app`.
- Do not merge it into `main`.
- Do not change the Vercel production project/domain for the existing live store.
- Do not add Supabase service-role credentials to `.env`; use only the public anon/publishable key and URL.

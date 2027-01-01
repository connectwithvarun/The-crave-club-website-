# The Crave Club

A Next.js restaurant website and Admin Studio with a searchable menu, PDF downloads, promotional offers and role-based team access.

## Run locally

1. Use Node.js 24 LTS and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Enter the Supabase project URL, publishable (or legacy anon) key and public site URL in the local file.
3. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

The application needs a configured Supabase project. For a new database, see [Admin setup](ADMIN_SETUP.md). The SQL files contain schema definitions and starter content. **Do not run the full setup or seed on an existing production project.**

## Checks

Run `npm run lint`, `npm run typecheck`, `node --test tests/*.test.mjs` and `npm run build`. The separate database integration test under supabase/tests requires PGlite.

## Deployment

Configure the three variables listed in `.env.example` through your hosting provider. Values prefixed with `NEXT_PUBLIC_` are available to visitors at runtime. Use only the client-safe publishable or anon key there. Keep the privileged service role key inside Supabase. The create-team-account function is deployed separately from the website.

This source package excludes local environment values, accounts, database exports, uploaded media, build output and deployment credentials.

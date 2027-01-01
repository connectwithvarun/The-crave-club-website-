# THE CRAVE CLUB — Supabase & Admin Studio Setup Guide

## Exact Pixel-Sampled Brand Palette
Sampled directly from the attached CHOMPO reference image using `sharp`:
- **Primary Bright Red:** `#D51519`
- **Warm Ivory Cream:** `#FFF9E7`
- **Deep Black:** `#000000`

## 1. Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor** and run the migration files in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_storage.sql`
   3. `supabase/migrations/0003_functions.sql`
   4. `supabase/migrations/0004_admin_access.sql`
   5. `supabase/migrations/0005_admin_activity.sql`
3. Run `supabase/seed.sql` to populate all 12 categories, sample menu items (including the 4 exact signature products), 6 Crave Box combos, brand colors, pre-launch store settings, and ordering platforms (disabled by default).

> **Note:** Replace any initial menu items/prices in `supabase/seed.sql` or through **Admin Studio → Menu Items** once you finalize your master menu document.

## 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=https://example.com
```
Keep the service role key in Supabase. The website does not need it.

Netlify builds use the primary site URL from Netlify. For other hosts, set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin before building. After a domain change, rebuild and check `/sitemap.xml`, `/robots.txt` and the canonical links on `/` and `/menu`.

## 3. Create the First Owner Account Securely
Public registration is disabled for security.
1. In the Supabase Dashboard, go to **Authentication → Users → Add User** and create your owner email & password.
2. Copy the newly created user's **UUID** (`id`).
3. Run in **SQL Editor**:
```sql
insert into public.user_roles (user_id, role)
values ('PASTE_USER_UUID_HERE', 'owner')
on conflict (user_id, role) do nothing;
```
4. Visit `/admin/login` and sign in!

## 4. Storage Bucket
`0002_rls_and_storage.sql` automatically creates the public `crave-media` bucket (8 MB limit, JPG/PNG/WebP/SVG/PDF) with RLS policies permitting only `owner` and `manager` roles to upload, update or delete assets.

## 5. Deployment Notes (Vercel / Netlify)
- Add the same environment variables in your host dashboard.
- Both `/menu` and `/api/menu-pdf` render dynamically (`force-dynamic`) so published price updates appear immediately on the website and downloadable PDF without rebuilding.
- Review Vercel/Netlify commercial hosting terms and Supabase free-tier pausing/storage limits before launching publicly.

## Existing installations
For the permissions update on a database with migrations 0001–0003, apply only `0004_admin_access.sql` before releasing the app. Do not rerun the seed or full setup. Only owners can update profiles, including account activation.

### Activity history
After 0004, apply `supabase/migrations/0005_admin_activity.sql` once with the database owner account. Do not rerun the seed or full setup on an existing installation. The migration installs triggers for future changes only. Existing history stays intact. Owners and managers can read the log. App clients cannot write directly to it.

Each changed row creates one entry. A layout publish can update several sections. The log excludes customer analytics, logins and read-only actions. It records field names and selected before/after values, without copying full records. Role changes without a signed-in actor appear as system actions. The media trigger applies to the crave-media bucket when storage.objects exists. If a trigger fails, its corresponding change rolls back.

## Adding team members after setup

Deploy the create-team-account Supabase Edge Function to the same project used by Admin Studio. It validates the bearer token with Supabase Auth and checks the active owner profile. Keep the service role key inside Supabase.

Sign in as the owner and open **Users & Roles → Add team member**. Enter a verified team email, set a unique password of at least 12 characters, choose Staff or Manager, and select **Create account**. The login appears in Authentication → Users. No invitation is sent. Share the password securely. If the account has no role, use **Manage access** on that row to grant it.


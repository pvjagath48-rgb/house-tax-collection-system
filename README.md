# House Tax

A considered digital home for property tax records, assessments, and civic support. The interface is a student-built civic-service prototype, not an official municipal portal.

## What works

- Original procedural Three.js house scene, motion-aware reveals, responsive navigation, and INR estimate calculator.
- Supabase email registration, sign-in, password reset, and role-based portal access.
- Database-backed property, assessment, payment-history, and complaint workflows protected by row-level security.
- Indian rupee formatting using `Intl.NumberFormat('en-IN', { currency: 'INR' })`.
- Demo payment intents only. No payment gateway is connected, money is never collected, and an intent never marks tax as paid.
- Empty states are shown when real records are unavailable; the portal does not substitute sample records for a resident's data.

The Supabase database migrations must be applied before authentication and record workflows can operate.

## Technology

- React, TypeScript, Vite, and Tailwind CSS
- Three.js for the original procedural 3D model
- Framer Motion, GSAP/ScrollTrigger, and Lenis for restrained, reduced-motion-aware transitions
- Supabase Auth and Postgres Row Level Security

## Run locally

1. Install Node.js 20 or newer.
2. Install dependencies:

   ```powershell
   npm install
   ```

3. Copy `.env.example` to `.env.local`, then set the Supabase project URL and **publishable** key:

   ```text
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open `http://localhost:5173`.

Build and preview the production bundle:

```powershell
npm run build
npm run preview
```

## Set up Supabase

1. Create a Supabase project.
2. In **SQL Editor**, run the files in `supabase/migrations/` in filename order:
   - `20261031000000_schema.sql`
   - `20261031000100_security_and_functions.sql`
3. Enable Email under **Authentication → Providers**.
4. Under **Authentication → URL Configuration**, set the site URL to your deployed site and add these redirect URLs:
   - `http://localhost:5173/**`
   - `https://house-tax-collection-system-mowz.vercel.app/**`
5. Check the home-page service indicator. It should report Supabase reachable after the schema is installed. Sign in to verify authenticated, row-level-secured access.
6. `supabase/tests/security.sql` is for a development database only; it creates temporary test users in a transaction.

Public registration creates a citizen profile. To establish the first administrator, register and verify the intended account, then promote that exact user from the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'your-verified-admin-email@example.com'
);
```

Confirm exactly one row was updated. Do not expose a service-role key in the browser or store it in this repository. Role and ward changes for other users must use the audited database functions.

## Deploy to Vercel

The `vercel.json` rewrite supports the app's client-side routes. In the Vercel project settings:

1. Set the framework preset to **Vite** and the build command to `npm run build`.
2. Set the output directory to `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the required deployment environments.
4. Redeploy after setting environment variables; Vite embeds these public values during the build.

Only the publishable key belongs in frontend configuration. Supabase Row Level Security is the access-control boundary.

## Tax and payments

The calculator is an illustration, not an official tax quote. Its example percentage must not be used as a municipal tax rule. Configure the rates and assessment formula supplied by the relevant authority before operational use.

The payment workflow can create a database-backed demo intent for testing. A trusted payment-provider callback and server-side verifier are required before actual payments or successful payment records can be supported.

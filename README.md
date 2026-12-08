# Digital House Tax System

**House Tax Collection Through Digital Media** is a VTU minor-project prototype exploring how residents and municipal administrators could use a clear digital workflow for property tax information and service requests.

The current build is a frontend demonstration. It uses clearly labeled sample records; it is not an official government service and does not collect payments.

## Walk through the prototype

1. Start the local server using the steps below.
2. Open `http://localhost:8000/`.
3. Choose **Explore Citizen Demo** to review sample property details, tax status, payment history, and complaints.
4. Return to the home page and choose **Open admin demo** to review the sample administration dashboard and management screens.
5. Use the sun/moon control to switch themes.

Demo access is temporary for the current browser session. It is not real authentication or authorization.

## Project structure

- `index.html` — home page
- `login.html` — sign in page
- `register.html` — registration page
- `citizen-dashboard.html` — resident dashboard
- `property-details.html` — property summary and payment details
- `payment-history.html` — payment records and search
- `admin-dashboard.html` — admin summary dashboard
- `manage-properties.html` — property management screen
- `manage-tax.html` — tax assessment management screen
- `complaints.html` — complaint submission and ticket list
- `css/` — styling files
- `js/` — JavaScript logic and demo data
- `assets/vendor/` — local Bootstrap, Bootstrap Icons, and Chart.js files used by the prototype
- `supabase/migrations/` — PostgreSQL schema, access policies, and trusted database functions
- `supabase/tests/security.sql` — SQL checks for citizen, officer, and administrator access boundaries

## How to run locally

1. Open the project folder in VS Code.
2. Open the integrated terminal.
3. Run this command:

```bash
python -m http.server 8000
```

4. Open this URL in your browser:

```text
http://localhost:8000/
```

## Important notes

- The project uses demo data only.
- Supabase is not connected yet. The SQL migrations define the database and controls, but must be applied to a Supabase project before the frontend can use them.
- Payment actions and registration are simulations. No money is charged and no account or record is saved to a real database.
- Demo sign-in uses browser storage only. It must not be used as production authentication.
- This is a frontend learning project, not an officially authorized government portal.

## Database setup (Phase 2)

1. Create a Supabase project and open **SQL Editor**.
2. Run the files in `supabase/migrations/` in filename order.
3. Use `supabase/tests/security.sql` in the Supabase SQL Editor to check the row-level access boundaries. Run it only in a development project because it creates temporary test users inside a transaction.
4. Do not configure frontend authentication yet. That integration is a separate phase and requires the project's URL and publishable key.

The initial assessment formula is `round(assessment_value * tax_rate / 100, 2)`. `tax_rate` is a percentage stored on each property. This is a configurable teaching example, not an official municipal formula; replace it with the rules provided by the relevant local authority before real use.

Public registration always creates a `citizen` profile. To establish the first administrator, first register and verify the intended account, then use the Supabase SQL Editor (which runs with database-owner privileges) to promote that exact Auth user:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'your-verified-admin-email@example.com'
);
```

Confirm exactly one row was updated. Keep administrator assignment limited to trusted project owners. Once an administrator exists, role and ward changes must go through the database functions; never add a service-role key to the browser.

## Suggested project explanation

- **Problem:** Residents may find it difficult to locate tax dues, payment records, and service support.
- **Proposed solution:** A responsive citizen portal and an administrative view for sample property and assessment records.
- **Current scope:** Frontend navigation, demo data, filtering, charts, theme switching, and simulated flows.
- **Future work:** Supabase Auth, database tables with Row Level Security, verified payment-gateway callbacks, receipt generation, and production security testing.

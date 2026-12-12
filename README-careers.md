# Careers & internship applications

The careers section has:

- **/careers**: hero, open internships, company culture and how hiring works.
- **/careers/&lt;role&gt;**: each internship's details and its application form
  (`sales-intern`, `web-developer-intern`, `app-developer-intern`).
- **/api/careers/apply**: saves an application and its resume, then emails the
  applicant a confirmation.
- **/admin/applications**: the hiring dashboard. Admins sign in, filter and
  search applications, open resumes and change each application's status
  (Applied, Under Review, Shortlisted, Interview, Selected, Rejected).

Roles, descriptions, skills and deadlines live in `lib/careers/positions.ts`.
A role closes automatically after its deadline (end of day, India time).

## How the data is protected

- Applications are stored in Supabase Postgres with row-level security. The
  public can't read anything; the website saves new applications on the server
  with the service role key.
- Only accounts listed in the `admin_users` table can read applications, and
  they can change only the status and private notes. Every status change is
  recorded with who made it and when.
- Resumes go to a **private** storage bucket (PDF only, 4 MB max, checked by
  file signature, not just the name). Admins open them through signed links
  that expire after 10 minutes.
- One application per email per role (enforced by the database).
- Spam protection: a hidden honeypot field, a same-site check and a limit of
  5 applications per network per hour. IP addresses are stored only as a
  keyed hash.
- Admin pages are never cached or indexed by search engines.

## One-time setup

### 1. Supabase project

1. Create a new Supabase project for TechsBridge (region: Mumbai is closest).
2. Open **SQL Editor**, paste the whole of
   `supabase/migrations/20261212000000_internship_applications.sql` and run it.
3. **Authentication → Sign In / Providers**: turn off "Allow new users to sign
   up", so nobody can create accounts on their own.
4. **Authentication → Users → Add user**: create your admin account with your
   email and a strong password (tick "Auto Confirm User").
5. Make that account an admin. In the SQL editor run, with your email:

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'you@example.com';
   ```

   Repeat for anyone else who should see applications. To remove someone,
   delete their row from `admin_users`.

### 2. Resend (confirmation emails)

1. Create a Resend account and add the domain `techsbridge.in`.
2. Add the DNS records Resend shows (where the domain's DNS is managed) and
   wait until the domain shows as verified.
3. Create an API key with "Sending access".

Without these, applications are still saved; only the email is skipped.

### 3. Environment variables (Vercel → Settings → Environment Variables)

| Name | Where to find it |
| --- | --- |
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable (or anon) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → secret / service_role key. **Mark it Sensitive.** |
| `RESEND_API_KEY` | Resend → API Keys. **Mark it Sensitive.** |
| `CAREERS_FROM_EMAIL` | e.g. `TechsBridge Careers <careers@techsbridge.in>` (must be on the verified domain) |
| `CAREERS_REPLY_TO` | Optional: the address applicants' replies should go to |

Add them for Production and Preview, then redeploy.

## Development

```bash
cp .env.example .env.local   # fill in the values above
npm run dev
npm test                     # validation and API tests (no database needed)
npm run typecheck
npm run lint
```

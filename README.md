# ResearchConnect (Next.js + Supabase)

Built from the agreed Figma designs and Log Task 4 development plan.

## What is built (all ten Must Have stories)
| Story | Where |
|---|---|
| US01 Register, login, roles | `/register`, `/login`, `middleware.ts`, `handle_new_user` trigger |
| US02 Privacy and consent | `/privacy`, consent box on sign-up and on Express Interest |
| US03 Form help | `lib/validation.ts` (shared messages), inline errors on every form |
| US04 to US06 Browse, filter, details | `/participant/browse`, `/participant/study/[id]` |
| US07 Express interest | `/participant/apply/[id]`, `/participant/applications` |
| US08 to US10 Researcher tools | Done: dashboard, create/edit/close studies, review applications, accept/decline |

Live site: https://researchconnect-ashy.vercel.app. The anonymous usability test form is at `/testing`.

## Set up
You need Node.js 20 or later, a Supabase project and an email account that can send over SMTP (for example Gmail with an app password).

1. Create a project at supabase.com.
2. In the SQL editor, run every file in `supabase/migrations/` in order: `0001_init.sql`, `0002_contact_and_drafts.sql`, `0003_hardening.sql`, `0004_private_helpers.sql`, `0005_performance.sql`, `0006_landing_studies.sql` and `0007_usability_responses.sql`.
3. Authentication > Hooks > Customize Access Token (JWT) Claims: choose Postgres, function `public.custom_access_token_hook`. This puts each account's role in its session token so pages don't look it up on every click (the app still works without it, just one query slower).
4. Authentication > URL Configuration: set the Site URL to `http://localhost:3000` (or your deployed address), and add `/auth/callback` and `/auth/confirm` on that address as redirect URLs.
5. Copy `.env.example` to `.env.local` and fill in every value: the project URL, the anon key, the service-role key (server only) and the SMTP settings. The app sends its own confirmation and password-reset emails, so sign-up needs working SMTP.
6. `npm install` then `npm run dev`, and open http://localhost:3000.
7. Register a researcher account, confirm it from the email, then run `supabase/seed.sql` to add fictional studies. Register a participant account to browse them and express interest.

### Deploying
Import the repository into Vercel and add the same settings as `.env.local` under Project Settings > Environment Variables, with `NEXT_PUBLIC_SITE_URL` set to the Vercel address. Add that address's `/auth/callback` and `/auth/confirm` paths in Supabase. Every push to `main` deploys automatically. GitHub Actions (`.github/workflows/ci.yml`) type-checks and builds each push and pull request, reading its settings from the repository's GitHub Secrets.

## Security notes (Log Task 3, R01 to R10)
- Row-level security is on for every table. Researchers read applications only for studies they own.
- Roles are fixed at sign-up and cannot be changed from the client (trigger).
- Applicant details are copied into the application at apply time, so researchers never read `profiles`.
- A researcher can change an application's status only, not the applicant's details (trigger).
- Login gives one generic error for any failure. Reset-password gives the same reply for known and unknown emails.
- The anon key is public by design. The service-role key is used only on the server (`lib/supabase/admin.ts`, marked `server-only`) to send the app's own emails; keep it in `.env.local` and never give it a `NEXT_PUBLIC_` name.

## Performance notes
- Judge speed on a production build: `npm run build` then `npm start`. `npm run dev` compiles each page on first visit and does not prefetch, so it is always slower.
- `npm run dev` uses Turbopack (faster page compiles than webpack).
- Host the app in the same region as Supabase (`eu-central-1`, Frankfurt). `vercel.json` pins Vercel functions to `fra1`; on another host, pick a Frankfurt region.
- Role checks read the `user_role` claim from the session token (see step 7), and pages verify the token locally (`getClaims`), so a signed-in click costs one Supabase round trip for the page's own data.
- Independent queries on a page run in parallel (`Promise.all`); the applicant page fetches everything in one nested query.

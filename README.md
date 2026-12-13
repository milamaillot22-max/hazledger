# HazLedger

SDS management & OSHA HazCom (29 CFR 1910.1200) compliance SaaS for US dental,
veterinary and medical practices.

## Stack

- Next.js 16 (App Router, Cache Components) · React 19 · TypeScript
- Tailwind CSS v4 (tokens in `src/app/globals.css`) · shadcn/ui (radix, `components.json`)
- Fonts: Plus Jakarta Sans (headings, `font-heading`) · Inter (body, `font-sans`)
- zod for env validation (`src/lib/env.ts`)

## Getting started

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Structure

```
src/
  app/
    (marketing)/   landing page — navbar, footer, sticky mobile CTA
    (auth)/        /login, /signup — split-screen layout (Supabase wiring next)
    (app)/         authenticated shell — /dashboard (SDS library + scanner next)
  components/
    ui/            shadcn primitives (add more: npx shadcn@latest add dialog)
    marketing/     landing sections
    brand/         logo
  config/site.ts   brand name, routes, nav, CTA links — single source of truth
  features/
    sds/           SDS domain model (16 GHS sections, pictograms, statuses)
    auth/          auth form shell
  lib/             utils (cn), env
```

## Design system

| Token | Value | Use |
| --- | --- | --- |
| `bg-background` | `#F8FAFC` | page background |
| `bg-white` / `bg-card` | `#FFFFFF` | cards (`shadow-lg shadow-slate-200/50`) |
| `bg-primary` | `#0284C7` | medical blue — buttons, links, key icons |
| `bg-success` | `#059669` | health emerald — OSHA compliance, success |
| `bg-brand-soft` | `#F0F9FF` | tinted icon tiles, pills |
| `text-slate-900` / `text-slate-600` | | headings / body |
| `.card-soft` | white + `slate-200/80` hairline | elevated cards: one hairline border, two very soft shadows |
| `.band-pearl` | `#F8FAFC` → `#FFFFFF` | alternating section bands |
| `.bg-aurora` | faint sky/emerald radial wash | hero and page headers (decorative) |

**Light only** — no dark bands or night surfaces anywhere on the site.
Type: Geist (headings, wordmark) + Inter (body). Logo: `src/components/brand/logo.tsx` is a
plain typographic wordmark; `LogoMark` (neutral hairline frame) is kept for favicons/app chrome. **Photography** — curated
Pexels photos of modern dental, veterinary and medical clinics (`src/assets/images`, sources and
license in `CREDITS.md`), always paired with code-rendered product overlays
(`src/components/product/*`): home hero, specialty cards, solution pages, product gallery,
blog covers, final CTA and the sign-in panel. Review identifiable people before paid ads. Effects (`SpotlightCard`, `Magnetic`) are
decorative and disabled under reduced motion / touch.

## Site map

| Route | Content |
| --- | --- |
| `/` | Hero, demo, compliance flow, ROI dashboard, specialties, pricing, FAQ |
| `/product` | Product detail, features, security, comparison, roadmap |
| `/pricing` | Single Pro plan, calculator, pricing FAQ |
| `/solutions/[slug]` | Dental, veterinary, medical niche pages |
| `/resources/blog`, `/resources/blog/[slug]` | Sourced OSHA articles (`src/features/blog/posts.ts`) |

## SDS scanner

Upload a PDF or photo → Claude extracts product, hazards, CAS numbers and the 16
sections → a human reviews → the record goes live. Details: `src/features/sds/README.md`.

```bash
npm test   # unit tests (CAS validation, review flags)
```

Set `ANTHROPIC_API_KEY` in `.env.local` (and in your host) to enable it.

## SDS finder and revision watch

- **Find by name** (`/dashboard/sds/scan`, and "Find the SDS" on an ordered product with no SDS):
  `src/features/sds/finder/search.ts` asks Claude with web search + web fetch for the official PDF
  (manufacturer first, then a healthcare distributor). `parse.ts` keeps only URLs the search actually
  opened (web fetch), safe to download, best first. The manager picks one; `download.ts` fetches it
  (HTTPS on 443, ≤ 20 MB, `%PDF-` header, ≤ 3 redirects, every resolved address must be public: the
  check runs in the socket's own DNS lookup, so no rebinding gap), stores it in `sds-files/<clinic>/`
  and the normal scanner + human review take over (`src/features/sds/scan.ts`). The review shows where
  the file came from and flags a different product name than the one searched.
- **Revision watch**: `/api/cron/sds-revisions` (hourly, 3 SDSs per run) re-checks each confirmed SDS
  every 90 days (`REVISION_CHECK_DAYS`). When the supplier's site has the same product with a later
  revision date, `sds_documents.newer_version` is set: banner on the SDS page ("Scan the new version" /
  "Keep this version") and a notice in the library. Nothing is replaced automatically.
- Tested in `tests/sds-finder.test.ts` (address and URL rules, reply parsing). The live check on real
  products is `.github/workflows/ai-features-eval.yml` (needs the `ANTHROPIC_API_KEY` secret).
- Migration: `20261213120000_sds_finder_revisions.sql`.

## Shelf scan

`/dashboard/sds/shelf`: up to 4 photos of a cabinet, shelf or cart. `src/features/shelf/extract.ts` asks
Claude (vision, structured output) for every container: the name only if readable (never guessed from
shape or color), chemical or not, and whether it is a filled container with no label. `match.ts`
compares each product with the library (same conservative matching as supply orders) and returns what
to do: no SDS (find it or scan it), unlabeled container (print a label, 1910.1200(f)(6)), name not
readable, SDS in review, SDS on file. The photos are uploaded to `sds-files/<clinic>/shelf/` and deleted
right after the check; nothing is added to the library without the manager. Tested in `tests/shelf.test.ts`;
live check with a generated photo in `.github/workflows/ai-features-eval.yml`.

## Ask HazLedger

`/dashboard/ask` (every member): a question about the practice's products, answered by Claude from the
clinic's **confirmed** SDSs only (`src/features/assistant`). The library is sent as numbered `<sds key="S1">`
blocks (ids stay on the server, `<`/`>` stripped from document text) in a cached system block; the
structured answer names the SDSs and sections it used, which become links. An answer that claims to
come from the SDSs but cites none is downgraded to "Your SDSs don't say". Emergencies get Section 4
steps and 911 / Poison Help first; no medical advice or dosing. Tested in `tests/assistant.test.ts`; live
check on an invented library in `.github/workflows/ai-features-eval.yml`.

## Multi-location overview

`/dashboard/locations` (linked from the dashboard and the Team page when the user has 2+ locations):
every location's inspection check computed live with the same rules (`loadReadinessInput` +
`evaluateReadiness`, member session and RLS), worst first, with points to fix, questions to answer,
SDSs to review, ordered products without an SDS, newer SDS versions and the next step. "Open this
location" switches the active clinic and lands on its inspection check. Up to 30 locations
(`MAX_LOCATIONS`). Pure part tested in `tests/locations.test.ts`.

## Team QR access

`/dashboard/team-access` shows the clinic's QR code and prints a US Letter poster
(`/dashboard/team-access/print`, `@media print`). Staff scan it to open `/c/<token>` —
a login-free, read-only view of **confirmed** SDSs (first aid, spills, PPE first),
served only through `get_public_safety_library()`. Owners can regenerate the code,
which disables old posters. Set `NEXT_PUBLIC_SITE_URL` to the production domain before
printing; "Open the full SDS" links appear once `SUPABASE_SERVICE_ROLE_KEY` is set.

**Offline.** `public/staff-sw.js` (scope `/c/`) keeps the last copy of the staff page on
the phone: network first with a 6 s timeout, cached copy when there is no signal (a
basement storeroom, a power cut). The page shows when that copy was saved. Each poster
also gets a web manifest (`/c/<token>/app.webmanifest`) so staff can add it to their home
screen. Only `/c/<token>` pages and `/_next/static/` assets are cached; nothing else.

## Growth surfaces

- **Risk & ROI calculator** (`src/features/roi/calculator.ts`, tested): published OSHA
  maximums + size reduction from `src/config/compliance.ts`, editable time assumptions,
  plan prices from `src/config/pricing.ts`. ROI counts staff time only — never risk avoided.
- **Pricing** (`src/config/pricing.ts`, tested): one plan, Pro $149 per location, annual =
  2 months free; prices show monthly by default with the annual price as a subtitle. Plan
  limits are commercial terms, enforced once billing (Stripe) ships. Pro = unlimited AI scans
  (fair use), binder import, inspection report, priority support — **shipped features only**
  (a test fails if a Pro feature or matrix cell is marked "soon").
- **Inspection report** `/dashboard/sds/report`: dated SDS index (CAS, signal word, revision,
  items to check) printed or saved as PDF from the browser; logic in `src/features/sds/report.ts`.
  The chosen plan/billing is stored on new accounts (`selected_plan`, `selected_billing`).
- **Domain**: `NEXT_PUBLIC_SITE_URL` defaults to `https://gethazledger.com` (canonical URLs,
  Open Graph, sitemap, QR posters). Set `http://localhost:3000` locally only to test QR links.
- **Solution pages** `/solutions/{dental-compliance,veterinary-safety,medical-clinics}`:
  content in `src/features/solutions/data.ts`, OG image, SoftwareApplication + FAQ +
  Breadcrumb JSON-LD, `sitemap.xml`, `robots.txt`. The trial form prefills `/signup` and
  stores `signup_source` on the new account.
- **Activation**: onboarding → `/dashboard/team-access?welcome=1` → print poster
  (`clinics.qr_poster_printed_at`) → scan → confirm.

## Inspection check (readiness)

`/dashboard/readiness` scores the clinic against every HazCom point an OSHA inspector checks.
Each rule lives in `src/features/readiness/rules.ts` with the paragraph it comes from
(29 CFR 1910.1200 / 1910.1020) and a link to osha.gov; `evaluate.ts` applies them (tested in
`tests/readiness.test.ts`).

- **Verified by HazLedger** (from the clinic's records): chemical list (e)(1)(i), a full SDS per
  product (g)(1), SDSs confirmed and visible to staff (g)(8), team QR on and poster printed (g)(8),
  initial and new-hazard training (h)(1).
- **Confirmed by the manager** (facts only the clinic can see): labels (f)(6), (f)(9), (f)(10),
  access without barriers (g)(8), revised SDSs replaced (g)(8), training content (h)(2)–(h)(3),
  signed written program (e)(1), (e)(4), HazCom 2024 update (j)(2)(ii), (j)(3)(ii).
- SDS age is shown as information only: OSHA sets no expiry date for an SDS.
- **Keeping rules current**: `RULES_REVIEWED_ON` must be under 12 months old or a test fails
  (review each rule against osha.gov every January, with `src/config/compliance.ts`). When a
  requirement changes, bump the rule's `version`: earlier answers stop counting and the manager
  is asked again. Every answer also expires after a year.
- **Inspection day** (`/dashboard/readiness/inspection-day`): the documents to hand an inspector
  ((e)(1), (e)(4), (e)(1)(i), (g)(11), (g)(8), (h), (f)(6)), each marked ready when the readiness
  rules behind it are in order, and how the visit runs under 29 CFR 1903.7(a)–(d), 1903.8(a) and
  1903.9(c). Data in `src/features/readiness/inspection-day.ts`, tested in
  `tests/inspection-day.test.ts`; reviewed together with the rules.

## Supply orders (zero data entry)

`/dashboard/orders`: the clinic uploads an order confirmation or invoice (PDF or photo), or
forwards it to `<mailbox>+<clinic token>@domain` (`clinics.orders_inbox_token`).

- `src/features/orders/extract.ts`: Claude lists the purchased lines and suggests
  chemical / not_chemical / unsure. It is told never to guess "not_chemical"; the manager
  confirms every line ("Accept the sure suggestions" never touches "unsure" lines).
- `match.ts`: conservative name matching against the SDS library (sizes, packs and catalog
  numbers ignored; a different number such as "CaviWipes" vs "CaviWipes 1" never matches),
  plus a manual link to an existing SDS. Tested in `tests/orders.test.ts`.
- A confirmed chemical with no SDS feeds the readiness rule `ordered_chemicals_have_sds`
  (1910.1200(g)(1), (e)(1)(i)), Inspection day and the Monday email.
- Email: `/api/cron/orders-inbox` (every 15 min, `vercel.json`) signs in over IMAP
  (`ORDERS_IMAP_*`, defaulting to the SMTP mailbox), fetches only unseen messages addressed to
  `<mailbox>+…`, imports PDF/photo attachments (also inside a forwarded message) or the email
  text, then moves the message to the "HazLedger orders" folder. Other mail is never touched.
- Fair use: 200 orders per month (20 during the trial).

## Micro-trainings (EN / ES)

`/dashboard/training/modules`: one 3-minute training per confirmed SDS, written by Claude from
the SDS fields only, in English and Spanish (same quiz, same answers; checked by
`moduleProblems`). The manager reads and approves it once, can add the practice's own
procedures ((h)(3)(iii)), then creates a private link per employee (`/t/<token>`, 30 days,
no login). The employee reads in either language, passes the 3 questions and signs with
the registered name; HazLedger records a `new_hazard` training with the quiz score and the
signature. A module is flagged outdated when its SDS is reviewed again. Basis:
1910.1200(h)(1), (h)(3), and OSHA's Training Standards Policy Statement (April 28, 2010) on
training in a language employees understand. Tested in `tests/micro-training.test.ts`.

## Emergency assistant ("What happened?")

On the team QR page (`/c/<token>`), staff tap a situation (eyes, skin, breathed in, swallowed,
spill, fire), then the product, and get numbered steps in English or Spanish (default from the
phone's language), with 911, Poison Help and the manufacturer's emergency number.

- `src/features/emergency/generate.ts`: Claude writes the steps from SDS Sections 4, 5, 6 and 8
  only; nothing the SDS does not state, empty when it is silent. `guideProblems` checks that EN
  and ES match. Stored in `sds_documents.emergency_guide`.
- Prepared right after an SDS is confirmed (`after()` in `confirmSdsReview`); the hourly cron
  `/api/cron/emergency-guides` fills any gap (live clinics only, 8 per run).
- Until a guide exists, the page shows the SDS section summary itself. Corrosive products (GHS05)
  add the eyewash reminder, 29 CFR 1910.151(c).
- Basis: 1910.1200(g)(2) (Sections 4–6), (g)(10) (SDS information may be kept as operating
  procedures), (h)(3)(iii) (emergency procedures). Tested in `tests/emergency.test.ts`.

## Room map

`/dashboard/sds/rooms`: the practice's rooms and a product × room grid (`work_areas`,
`sds_work_areas`). Each room prints its own QR poster (`/dashboard/team-access/print?area=<id>`)
that opens the staff page on that room (`/c/<token>?area=<id>`): the emergency assistant and the
library show that room's products, plus any product not yet placed (nothing is ever hidden).
Basis: 1910.1200(g)(8) (SDSs accessible in the work area), (e)(1)(i) (list by work area).
Tested in `tests/rooms.test.ts`.

## Bloodborne pathogens (29 CFR 1910.1030)

`/dashboard/bloodborne`: the Exposure Control Plan inputs (exposure determination by job, controls,
vaccination and post-exposure providers, where the plan is kept), per-employee exposure and hepatitis B
status, BBP training sessions with the (h)(2)(i) fields, the annual safer-device review with front-line
input, and the sharps injury log (no names). `/dashboard/bloodborne/plan` prints the plan.

- `src/features/bloodborne/check.ts`: 10 points, each cited to 1910.1030 (pure, `tests/bloodborne.test.ts`).
  The sharps log is informative: offices of physicians and dentists, and employers with 10 or fewer
  employees, are exempt from Part 1904 (Subpart B, App. A; 1904.1), so (h)(5)(ii) does not require it.
- Veterinary practices: off by default (the standard covers human blood and OPIM; OSHA letter of
  Oct 15, 2002) until the practice says its team can be exposed to human blood.
- HBV status and the sharps log are readable by owners and admins only (RLS), (h)(1)(iii), (h)(5)(i).
- BBP training lives in its own tables so it never counts as HazCom training, and vice versa.

## Weekly digest (Monday email)

Vercel Cron (`vercel.json`) calls `/api/cron/weekly-digest` every Monday at 13:00 UTC
(8 AM Eastern in winter). For each clinic with a live plan it saves the week's readiness score
(`readiness_snapshots`) and emails owners and admins: score and trend, next steps, and what changed
in the library and training records over 7 days. `digest_sends` makes each clinic/week send once,
even if the job is retried. Unsubscribe: signed link → `/digest/unsubscribe` (a button, so mail
scanners can't unsubscribe anyone) and one-click `List-Unsubscribe` (RFC 8058).

Off until these are set in Vercel: `SMTP_USER`, `SMTP_PASSWORD` (an Infomaniak mailbox;
`SMTP_HOST`/`SMTP_PORT` default to `mail.infomaniak.com:587`, STARTTLS) and `CRON_SECRET`, plus
`SUPABASE_SERVICE_ROLE_KEY`. Optional: `DIGEST_FROM` (defaults to "HazLedger <SMTP_USER>") and
`DIGEST_SIGNING_SECRET` (defaults to a key derived from the service role key). Apply migration `20261209100000_readiness_and_digest.sql` first.

## AI spend and alerts

Every Claude call stores its tokens and estimated cost in `ai_usage`
(`src/lib/ai-usage.ts`, prices in `src/lib/ai-cost.ts`). The hourly cron
`/api/cron/owner-alerts` emails `ERROR_ALERT_TO` when this month's estimated spend
reaches 50 %, 80 % and 100 % of `AI_MONTHLY_BUDGET_USD` (default 50), and when
one day uses a quarter of the budget (a job stuck retrying, or abuse). When the
Anthropic account is out of credits, every AI feature says "temporarily
unavailable" and the same address gets an email at once (`src/lib/ai-alert.ts`).
These are estimates: turn on auto-reload in the Anthropic Console so the AI
never stops. The scanner and AI feature evaluations call Claude for real, so
they run on demand only (Actions tab).

The same hourly job emails the owner about each new trial and paying customer
(the first paying one with a reminder to turn on auto-reload) and, once a day
after 12:00 UTC, a report of sign-ups, customers and AI spend
(`src/lib/owner-alerts.ts`, `owner_activity()`). AI usage rows carry the clinic
they were made for, so spend can be read per clinic.

## Shared compliance file

`/dashboard/readiness/share`: owners and admins create a read-only link
(`/share/<token>`, 7, 14 or 30 days) for an inspector, an insurer or a head
office. It shows the inspection check with citations, the SDS index with PDFs
(5-minute signed links) and a training summary; staff names read "Employee N".
Links can be revoked, count their views, and open only while the plan is live
(`open_compliance_share()`, service role). Needs `SUPABASE_SERVICE_ROLE_KEY`.

## Billing (Stripe)

- **Products** in the HazLedger Stripe account: `HazLedger Pro` (Starter archived), prices with
  lookup keys `hazledger_{starter|pro}_{monthly|annual}` ($79/$790, $149/$1,490), tax code
  `txcd_10103001` (SaaS, business use). Missing prices are created on first checkout (fresh/test accounts).
- **Flow**: create clinic → `/dashboard/billing` (app pages redirect there until a plan exists) →
  Stripe Checkout with a **card required** and a 14-day trial (`trialing`, $0 today, one trial per
  clinic) → the success page confirms the session immediately; the webhook mirrors every change into
  `clinic_billing` (service role). Plan changes, card, invoices and cancellation: Stripe customer portal.
- **Gates** (`src/features/billing/entitlement.ts`, tested): trial capped at 15 SDSs / 30 scans;
  Pro unlimited (Starter retired; its limits remain only for legacy rows). No plan or ended subscription: no new scans.
- **Team QR**: live while trialing/active/past_due and for 14 days after a subscription ends, then the
  staff view shows "access paused". Enforced in SQL (`private.clinic_qr_live`), not only in the UI.
- **Stripe settings to keep on**: Billing → Subscriptions and emails → send a reminder email
  before a trial ends (several US states require it for auto-renewing trials).
- **Environment (Vercel → Settings → Environment Variables, never in the repo or chat)**:
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (webhook writes),
  optional `STRIPE_AUTOMATIC_TAX=true` once Stripe Tax registrations exist.
- **Webhook**: Stripe Dashboard → Developers → Webhooks → endpoint `https://<domain>/api/stripe/webhook`,
  events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
  `customer.subscription.deleted`.

## Claims policy

Marketing copy must stay literally true: no "OSHA certified/compliant" (OSHA certifies no
software), no ratings or testimonials until real ones exist, no fixed ROI claims. Update
`src/config/compliance.ts` every January from osha.gov/penalties.

- **Logo badge** reads "HazCom 2024 Ready" (the standard), never "OSHA … Ready" (OSHA endorses no software).
- **No chat / support widget** until a staffed support tool exists. Never imply live support.

## Push to GitHub

```bash
# 1. Create an empty private repo (GitHub CLI), then push
gh repo create hazledger --private --source=. --remote=origin --push

# …or with a repo you created on github.com
git remote add origin git@github.com:<you>/hazledger.git
git push -u origin main
```

`.env.local` is git-ignored — set the same variables in your host (Vercel/Netlify).

## Before launch

- Re-check OSHA penalty floors and HazCom 2024 copy against osha.gov.
- Replace `siteConfig.links.bookDemo` with a real booking link.
- Validate every product claim on the page (comparison table, trust badges) against what ships.

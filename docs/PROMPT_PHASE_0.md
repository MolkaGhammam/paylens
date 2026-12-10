# Claude Code prompt: Paylens v2, Phase 0

## Before you paste it (2 minutes)

1. Put this whole `phase0-kit` folder in the root of your existing Paylens repo, so you have `paylens/phase0-kit/docs/...`. Don't commit it yourself; Claude Code moves it into `docs/` on the new branch.
2. Make sure `main` has no uncommitted changes (`git status` is clean).
3. Open Claude Code in the repo root and paste everything between the two lines below.

**Branch name: `rebuild/v2-foundation`.** `rebuild/` says what kind of work this is (a fresh rebuild, not a feature or a fix), `v2` separates it from the old app, and `foundation` matches Phase 0 in the plan. It's created as an *orphan* branch: it starts with no files and no history from the old app, so the project is clean from the first commit, while `main` keeps the old version untouched. Later phases get short branches off it, like `feature/us-01-sign-in`.

---

You are setting up **Paylens v2**, a Tunisian payroll app (employees, HR, payroll admin) that explains every line of a payslip in English, French and Arabic. I'm building it as a portfolio project for payroll/ERP consulting roles, so it must look and work like a real, carefully made product: basic but working, nothing fancy and unfinished. I want to understand every step, so explain briefly what you do and why as you go.

Your job is **Phase 0 only**: a clean new project, the foundations from the plan, and the interface screens built to match the prototype exactly. Do not start Phase 1 (no payroll calculation engine, no real authentication, no employee CRUD on the backend).

## 0. Read first

Read these before writing any code. They are the source of truth; if this prompt and a document disagree, ask me.

- `phase0-kit/docs/PRODUCT_PLAN.md`: product plan. Follow the "Foundations (Phase 0)" section exactly.
- `phase0-kit/docs/design/INTERFACE.md`: design rules, tokens, storyline data and the screen list.
- `phase0-kit/docs/design/prototype/*.dc.html`: the 16 screens. These are the visual spec: copy colours, spacing, sizes, copy and layout. They're exported from a design canvas, so ignore `<x-dc>`, `{{ ... }}` placeholders and `support.js`; never copy those into the app.
- The old app on `main` (README, `backend/pom.xml` or build file, `frontend/package.json`) only to match the stack and versions. Use `git show main:<path>`. Do not copy old code.

Then give me a short plan (the commit list from section 4, adjusted if needed) and start.

## 1. Branch

```bash
git switch main && git pull
git switch --orphan rebuild/v2-foundation
```

`phase0-kit/` is untracked, so it survives the switch. Move its `docs/` into the repo's `docs/` (so `docs/PRODUCT_PLAN.md`, `docs/design/INTERFACE.md`, `docs/design/prototype/`) and delete `phase0-kit/` (keep this prompt as `docs/PROMPT_PHASE_0.md`). Never touch `main`, never force-push, never merge.

## 2. Stack (same as the old README)

- **Backend** (`backend/`): Java 21, Spring Boot 3.5.x (latest 3.5 patch), Maven or whichever build tool `main` uses, Spring Web, Spring Data JPA, Flyway, PostgreSQL, Spring Boot Actuator. Tests: JUnit 5 + Testcontainers (PostgreSQL).
- **Frontend** (`frontend/`): React 19 + TypeScript (same major versions as `main`'s `package.json`), Vite, React Router, i18next + react-i18next. Plain CSS with CSS variables for the tokens. No UI kit, no icon library, no Tailwind unless `main` already used it. Tests: Vitest + Testing Library.
- **Local**: `docker-compose.yml` with PostgreSQL 16.
- **CI**: GitHub Actions running backend and frontend tests and the frontend build on every push and pull request.

## 3. What Phase 0 must deliver

### Foundations (from the plan)

1. **Monorepo layout**: `backend/`, `frontend/`, `docs/`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.gitignore`, `.editorconfig`, a short `README.md`.
2. **Money**: a `Money` value object in Java (`BigDecimal`, scale 3, currency `TND`), one place that owns rounding. Unit tests for scale and rounding. No floats or doubles for money anywhere.
3. **Pay period**: a `PayPeriod` value (year + month, written `2026-12`), with tests.
4. **Database** via Flyway `V1__...sql`: a `company` table and a `pay_period` table, amounts as `NUMERIC(15,3)`, and a `rule_version` table with `valid_from` / `valid_to` (structure only, plus the 2026 version row; no rates engine yet). A seed migration with one fictional company.
5. **Hello API**: `GET /api/hello` reads the company row from PostgreSQL and returns codes, not sentences (for example `{ "companyName": "...", "messageCode": "HELLO" }`). `GET /actuator/health` works. An integration test with Testcontainers proves the API reads from the database.
6. **i18n**: `en.json`, `fr.json`, `ar.json`. Switching to Arabic sets `<html lang="ar" dir="rtl">` and the whole layout mirrors. Use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline-end`) everywhere so RTL works without special cases. Amounts formatted with `Intl.NumberFormat` and always 3 decimals (EN `2,161.884`, FR `2 161,884`, AR per `ar-TN`). A small `formatMoney` helper with tests.
7. **ADRs** in `docs/adr/`, one page each, numbered: `0001-monorepo-and-stack`, `0002-money-and-3-decimals`, `0003-rounding` (state the rule you used and that it must be verified against CNSS/tax practice before Phase 1), `0004-pay-period`, `0005-effective-dated-rules`, `0006-i18n-and-rtl`, `0007-codes-not-sentences`.
8. **Phase 0 done check** (from the plan): a hello page in EN, FR and AR (RTL) shows data read from PostgreSQL through the API, and CI is green.

### Interface: build the 16 prototype screens

Build every screen in `docs/design/prototype/` as a React page with the same layout, colours, type, spacing, copy and behaviour as the prototype. **Pixel-faithful matters more than anything else in this part.** Put the tokens from `INTERFACE.md` in one `tokens.css`, and build a few shared components (`Button`, `Arch`, `Door`, `Steps`, `Header`, `LanguageSwitch`, `MoneyAmount`, `StatusPill`) instead of copying inline styles 16 times.

Hard rules (from `INTERFACE.md`): never green; no icons, emoji or gradients; very little text; one big number per screen; guided 1-2-3 steps; Readex Pro for Latin and Arabic; the door only on Welcome, Sign in, Payslip and Payroll run; no star or ceramic band.

- **Routes**: `/` Welcome, `/sign-in`, `/me` and `/me/payslips/:period` and `/me/details` (employee), `/hr/employees`, `/hr/employees/new`, `/hr/employees/:id`, `/payroll/runs`, `/payroll/runs/:period`, `/payroll/runs/:period/history`, `/payroll/rules`, `/admin/users`, `/admin/company`.
- **Data**: in Phase 0 the screens read typed fixture data from `frontend/src/fixtures/` that follows the storyline in `INTERFACE.md` exactly (30 Dec 2026, Amira 2,161.884 and +124.256 vs October, Sarra Mejri blocking the December run with "5 of 6 ready", December total net 11,433.391, +104.279). Shape the fixtures like the future API responses (codes, not sentences) so Phase 1 only swaps the data source. Do not calculate payroll in the browser.
- **Sign in**: no real authentication yet. The sign-in screen looks exactly like the prototype; signing in as one of the 4 people (as the prototype's links do) sets a role in memory and routes to their home. Note in the README that real sign-in is US-01 in Phase 1.
- **Interactions that the prototype has must work for real on the client**: language switch (EN/FR/AR, RTL), run wizard steps (Check, Check again, Calculate, Approve), add-employee steps with the live net estimate shown in the prototype and the validation messages in the user's language, "Why?" panels, compare-with-last-month. Nothing pretends to save to a server; anything that would need the backend just moves the screen to its next state, as in the prototype.
- **Later-phase screens** (My details, Rules, Users, Company) are built to match the prototype and stay read-only.
- **All three languages on every screen.** Write the French and Arabic yourself from the English and from the Arabic payslip prototype; use the official payslip terms (salaire brut, retenue à la source, net à payer; Arabic equivalents from `SbsPayslipArabic`).
- **Responsive**: the payslip must match `SbsPayslipPhone` at 390 px wide; other screens must stay usable on a phone.
- **Accessibility**: real buttons and links, visible focus ring (3px `#7C6FD8`), labels on every input, contrast AA.
- **Tests**: at least one render test per screen, a test that Arabic sets `dir="rtl"`, tests for `formatMoney`, the wizard step flow and add-employee validation.

When the screens are done, compare each one side by side with its prototype file (open both in a browser and take screenshots if you can) and fix any difference. List any difference you chose to keep and why.

## 4. Commits

Small, clean commits in Conventional Commits style, each one building and passing tests. Suggested order:

1. `chore: initialise v2 repository layout`
2. `docs: add product plan, interface spec and prototype`
3. `chore(backend): scaffold Spring Boot 3.5 on Java 21`
4. `feat(backend): add Money value object with 3-decimal TND`
5. `feat(backend): add PayPeriod value`
6. `feat(db): add Flyway schema and seed company`
7. `feat(api): add hello endpoint reading from PostgreSQL`
8. `chore: add docker compose for PostgreSQL`
9. `chore(frontend): scaffold React 19 + TypeScript with Vite`
10. `feat(frontend): add design tokens and Readex Pro`
11. `feat(i18n): add EN, FR, AR with RTL and money formatting`
12. `feat(ui): add shared components (Button, Arch, Door, Steps, Header)`
13. One commit per screen or small group of screens, for example `feat(ui): add welcome and sign-in screens`, `feat(ui): add employee home and payslip screens`, `feat(ui): add HR employee screens`, `feat(ui): add payroll run wizard and history`, `feat(ui): add later-phase admin screens`
14. `ci: run backend and frontend tests on GitHub Actions`
15. `docs: add ADRs 0001 to 0007`
16. `docs: write README and Phase 0 report`

Commit messages in English, imperative, under 72 characters, with a short body explaining *why* when it isn't obvious.

## 5. Push and report

- Push: `git push -u origin rebuild/v2-foundation`. Do not open a pull request unless I ask.
- Check the CI run on GitHub. If it fails, fix it in a new commit and push again.
- Write `docs/PHASE_0_REPORT.md` (one page, plain English): what was built, how to run it (`docker compose up -d`, then backend, then frontend, with the exact commands), what each folder is for, the decisions in the ADRs in one line each, what is fixture data, and what Phase 1 will replace.
- **README.md**: short and confident. What Paylens is (2 sentences), the stack, how to run it in 5 minutes, a link to the plan and the ADRs, and one line saying it is a portfolio project using fictional data. No long disclaimer section, no badges you can't back up.

## 6. Rules for the whole session

- Phase 0 only. If something belongs to Phase 1 or later, leave it out and add it to a "Next" list in the report.
- Basic but working beats fancy and broken. No placeholder buttons that do nothing, no "coming soon", no lorem ipsum.
- Don't add libraries I didn't list without telling me why.
- Never use green, icons or emoji, in the UI or in the README.
- After each commit, tell me in 2 or 3 lines what you did and why, in simple English.
- If a document is unclear or two rules conflict, stop and ask me instead of guessing.
- At the end, give me: the branch link on GitHub, the CI result, the commit list, and anything you could not match from the prototype.

---


# Phase 0 report

## What was built

- **Backend.** Spring Boot 3.5 on Java 21 with the `Money` value (three decimals, one rounding owner) and `PayPeriod` (`2026-12`). Flyway creates `company`, `pay_period` and `rule_version` (non-overlapping dates enforced by the database) and seeds a demo company, two periods and the 2026.1 rules row. `GET /api/hello` reads from PostgreSQL; Actuator health is on. 27 tests, using Testcontainers.
- **Frontend.** All 16 prototype screens, in English, French and Arabic with right-to-left layout, built from shared components (Button, Arch, Door, Steps, Header, MoneyAmount and others). Money is always shown with three decimals. 148 tests, including guards for the design rules (no green, no icons or gradients, logical CSS only, door only on four screens).
- **Tooling.** `docker-compose.yml` for PostgreSQL 16; GitHub Actions runs the backend tests and the frontend lint, tests and build.

## Run it

```
docker compose up -d
cd backend && JWT_SECRET=any-text-of-32-characters-or-more SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run   # JDK 21
cd frontend && npm install && npm run dev
```

Tests: `./mvnw verify` (backend, needs Docker) and `npm test` (frontend). Open http://localhost:5173; `/hello` shows the backend answering.

## Folders

- `backend/`: Spring Boot app (`money`, `period`, `company`, `api`, `db/migration`)
- `frontend/`: React app (`components`, `pages`, `i18n`, `fixtures`, `estimate`, `session`)
- `docs/`: product plan, interface spec and prototype, ADRs, this report

## Decisions (docs/adr)

1. Monorepo; Spring Boot and React with plain CSS.
2. Money has three decimals and is never a float.
3. Rounding: half up at the millime, in `Money` only; to be verified against CNSS and tax practice before Phase 1.
4. A pay period is a calendar month, `YYYY-MM`.
5. Rules are effective-dated and cannot overlap.
6. Three languages from the first screen; Arabic is right to left.
7. The API returns codes; the frontend writes the sentences.

## What is fixture data

Every screen except `/hello` reads typed fixtures in `frontend/src/fixtures/` (people, payslips, employees, runs, rules, users, company), shaped like the future API responses. Sign-in is a demo picker. The net estimate in Add employee is a labelled stand-in (`estimate/estimateNet.ts`). Employee detail pages for people not in the prototype, and the September, October and December histories, are invented.

## What Phase 1 replaces

Fixtures become API calls; the estimate becomes the payroll engine; the demo picker becomes real sign-in (US-01); employee create and edit, payroll runs and the audit trail get backend implementations.

## Next

1. Real sign-in (US-01).
2. Backend endpoints replacing each fixture, starting with payslips.
3. Verify the rounding rule against CNSS and tax practice (ADR 0003).
4. Payroll engine with effective-dated rules and stored explanations.
5. Employee create and edit, and the audit trail.
6. Proper plural and gender handling for names in French and Arabic.

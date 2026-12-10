# Paylens

Paylens is a payroll app for Tunisia that explains every line of a payslip in English, French and Arabic, so an employee can see where each millime went. Employees read their payslips, HR keeps the employee records, and payroll runs the month.

Stack: Java 21 and Spring Boot 3.5 with PostgreSQL 16 and Flyway on the backend; React 19, TypeScript and Vite on the frontend; Docker Compose for local setup and GitHub Actions for CI.

## Run it in five minutes

You need Docker, JDK 21 and Node 24.

```
cp .env.example .env        # then edit the values; .env is never committed
docker compose up -d
cd backend && SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run
cd frontend && npm install && npm run dev
```

Open http://localhost:5173. Run the tests with `./mvnw verify` in `backend/` (needs Docker) and `npm test` in `frontend/`.

In the dev profile you can sign in as Amira, Karim, Leila or Sami (password `password`) with the buttons on the Sign in screen.

## Project layout

- `backend/`: Spring Boot. `money/Money` (3 decimals, the only class that rounds), `period/PayPeriod`, `company/`, `auth/` (login, JWT, role rules), `api/` (errors as problem details with a code). Flyway migrations in `src/main/resources/db/migration/`.
- `frontend/`: React. `pages/` one file per screen, `components/` shared UI, `fixtures/` sample data shaped like the future API, `i18n/` English, French and Arabic with right-to-left, `session/` and `api.ts` for sign-in.
- `docs/`: product plan, interface spec and the 16 prototype screens (`design/`), decisions (`adr/`), reports.

## Tests and checks

- Backend: `./mvnw verify` in `backend/` runs the tests (needs Docker) and checks formatting. `./mvnw spotless:apply` formats the code.
- Frontend: `npm test`, `npm run lint`, `npm run build`, and `npm run format` or `npm run format:check`.
- CI runs all of these on every push, plus a secret scan.

## Sign-in

The username is the email. Passwords are hashed with BCrypt, tokens last 8 hours, and five failed attempts lock a username for 15 minutes. The demo people exist only in the `dev` profile: amira@medina-co.tn (employee), karim@ (HR), leila@ (payroll), sami@ (admin), all with the password `password`.

## Status

Phase 0 (foundation and the 16 screens on sample data) is done. Phase 1 replaces the sample data with a real API, one pull request at a time; real sign-in is the first. See `docs/PHASE_1_PLAN.md`.

## Read more

- [Product plan](docs/PRODUCT_PLAN.md) and [interface spec](docs/design/INTERFACE.md)
- [Architecture decisions](docs/adr/)
- [Phase 0 report](docs/PHASE_0_REPORT.md) and [Phase 1 plan](docs/PHASE_1_PLAN.md)

Paylens is a portfolio project. All people, companies and amounts are fictional.

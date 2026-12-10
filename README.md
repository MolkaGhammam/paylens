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

## Read more

- [Product plan](docs/PRODUCT_PLAN.md) and [interface spec](docs/design/INTERFACE.md)
- [Architecture decisions](docs/adr/)
- [Phase 0 report](docs/PHASE_0_REPORT.md)

Paylens is a portfolio project. All people, companies and amounts are fictional.

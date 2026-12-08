<div align="center">

<img src="docs/assets/paylens-banner.svg" alt="PayLens - Beyond the Numbers" width="100%" />

**Explainable payroll, from calculation to understanding.**

An independently developed portfolio project that turns fictional salary calculations into traceable payslips.

[![Java](https://img.shields.io/badge/Java-21-133b50?style=flat-square)](https://www.java.com/) [![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.6-133b50?style=flat-square)](https://spring.io/projects/spring-boot) [![React](https://img.shields.io/badge/React-19-2563EB?style=flat-square)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-7-2563EB?style=flat-square)](https://www.typescriptlang.org/) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-supported-133b50?style=flat-square)](https://www.postgresql.org/) [![License: MIT](https://img.shields.io/badge/License-MIT-2563EB?style=flat-square)](LICENSE)

![Status](https://img.shields.io/badge/Status-Active%20development-2563EB?style=for-the-badge)
![Stage](https://img.shields.io/badge/Stage-Early%20MVP-0B1736?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-2.0%20in%20progress-2563EB?style=for-the-badge)

[The idea](#the-problem) &nbsp; | &nbsp; [Features](#core-features) &nbsp; | &nbsp; [Architecture](#system-architecture) &nbsp; | &nbsp; [Getting started](#getting-started) &nbsp; | &nbsp; [Roadmap](#roadmap)

</div>

> [!IMPORTANT]
> **Work in progress:** PayLens is an early-stage personal project that I am actively building. It is not finished, and its design, features and rules will continue to evolve. It uses fictional data and illustrative rules; it is not ready for real payroll or legal or tax advice.

## The problem

A payslip can tell an employee what they earned without making it clear how deductions and tax produced that result. The gap between a final number and the decisions behind it makes payroll harder to understand and discuss.

PayLens explores a different approach: make each calculation traceable to a rule, its inputs and its output, while restricting access to sensitive employee information.

## The solution

PayLens applies configurable, fictional payroll rules to gross salary, persists the resulting payslip and exposes explanations for its individual lines. Employees can view their own payslips; HR can search the employee directory and create and list payroll runs. The backend enforces authentication, roles and ownership.

## Design direction

PayLens is evolving around a navy and royal-blue visual identity, with a responsive landing experience and role-aware application shell. The goal is to make dense payroll information easier to navigate through clear hierarchy, readable figures and explanations close to the numbers they describe. The interface and accessibility work are still in progress.

## Product showcase

The application has a login screen, an employee payslip view that walks from gross salary to take-home pay with a plain-language explanation for each step, and an HR payroll-run view. The screenshots below show the preserved v1 baseline; Phase 1 visuals have changed and need fresh review screenshots.

<details>
<summary>View the preserved v1 screenshots (fictional data)</summary>

**Sign in**

![PayLens login screen with empty sign-in fields](docs/screenshots/login.png)

**Employee payslip**

![Fictional employee payslip with payroll totals and lines](docs/screenshots/employee-payslip.png)

**Rule-level explanation**

![Fictional payslip showing an expanded Why panel](docs/screenshots/employee-explanation.png)

**HR payroll runs**

![HR payroll-run list and single-employee creation form](docs/screenshots/hr-payroll-runs.png)

Screenshots show the earlier application with fictional data; they do not represent the current V2 design.

</details>

## Core features

| Capability | Who can use it | Value |
| --- | --- | --- |
| Rule-based payroll calculation | HR creates a run | Consistent results from configurable fictional rates and brackets. |
| Per-line explanations | Owner for their own payslips; HR through the API | Makes a result traceable to a rule and its inputs. |
| Employee payslip view | Signed-in user | Shows stored totals and line amounts without recalculating them in the browser. |
| Payroll-run list and creation | HR | Provides a searchable employee selector, a paged newest-first run list and a single-employee creation form. |
| Access controls | All roles | The server checks roles and ownership before returning protected data. |

Administrators can read only their own payslips; there is no separate administrator interface. HR access to individual payslips is enforced by the backend.

## System architecture

```mermaid
flowchart LR
    UI[React + TypeScript] -->|REST / Bearer JWT| SEC[Spring Security + JWT]
    SEC --> API[Spring REST controllers]
    API --> SVC[Application services]
    SVC --> RULES[Payroll rules engine]
    SVC --> REPO[JPA repositories]
    REPO --> DB[(PostgreSQL)]
```

The frontend owns presentation and temporary session state. Controllers accept HTTP requests; services coordinate authorization, calculations and transactions; the rules engine produces calculation lines; repositories persist the results. See [architecture notes](docs/ARCHITECTURE.md).

## How the payroll engine works

For each employee entry, the service passes gross salary to the rules engine. The engine rounds monetary values to two decimal places with `HALF_UP`, calculates a contribution from gross salary, and calculates tax separately for each progressive bracket. It records a rule ID, amount and inputs for each line. The service persists those lines with the payslip so the explanation endpoint can present the stored calculation.

With the checked-in fictional configuration and a gross salary of **3,000.00**:

| Calculation | Result |
| --- | ---: |
| Contribution: 3,000.00 × 10% | 300.00 |
| Bracket 1: 1,000.00 × 5% | 50.00 |
| Bracket 2: 2,000.00 × 10% | 200.00 |
| Bracket 3: 0.00 × 15% | 0.00 |
| Total tax | 250.00 |
| Net: 3,000.00 − 300.00 − 250.00 | **2,450.00** |

```mermaid
sequenceDiagram
    participant HR
    participant API as Payroll API
    participant Engine as Rules engine
    participant DB as Database
    participant Employee
    HR->>API: Submit employee and gross salary
    API->>Engine: Calculate using configured rules
    Engine-->>API: Totals and rule lines with inputs
    API->>DB: Save run, payslip and lines
    Employee->>API: Request payslip explanation
    API->>DB: Load authorized stored lines
    API-->>Employee: Rule IDs, inputs and amounts
```

Rates and brackets are demonstration configuration, not tax advice. The backend uses `BigDecimal`; the frontend preserves monetary JSON values as decimal text and does not recalculate payslips.

## Engineering decisions

| Decision | Rationale and trade-off |
| --- | --- |
| Java and Spring Boot | A typed application stack with established HTTP, security and persistence integrations; it also brings framework configuration and dependencies. |
| Rules outside controllers | Keeps calculation logic testable without HTTP while services coordinate persistence and authorization. |
| Configurable rates and brackets | Demonstrates changeable rules without changing the calculation algorithm; this is not a historical rule-versioning system. |
| JWT and server-side authorization | Stateless authenticated requests and centralized access checks; token revocation and session management require further design. |
| JWT in React state | Avoids persistent browser storage; a refresh signs the user out. |
| Decimal calculations | `BigDecimal` and explicit rounding reduce binary floating-point errors; frontend parsing retains server decimals. |
| Tests around behavior | Unit and integration tests protect rules and access boundaries; they do not replace production or security testing. |

## Security and privacy

Passwords are BCrypt-hashed. The backend pins JWT verification to HS256, validates issuer and expiration, and applies role and ownership checks. An employee gets the same 404 response for a missing payslip and another employee's payslip. JWT signing material and demo passwords must be provided through local configuration, never committed.

The dev seeder requires the `dev` profile and an explicit enable setting. Optional local Gitleaks hooks scan staged changes and all local refs before push. Scanning does not prove the absence of secrets.

Logout and password changes revoke all currently issued sessions for that account through a server-side session version. This demonstration has no refresh-token flow, rate limiting, audit log, or deployment hardening. Never enable dev seeding in production. No security or legal compliance is claimed.

## Quality and testing

The project follows a test-first, red-green-refactor workflow. Backend tests cover payroll rules and validation, persistence, authentication, authorization and API behavior. Frontend tests cover login, payslips, explanations and HR interactions. Manual mutation checks can help verify that a deliberately broken behavior is detected; no coverage percentage or live CI status is claimed.

Run the commands below to verify the current checkout. Test results can change as development continues; no live CI status is claimed.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | Java 21, Spring Boot, Spring Data JPA |
| Database | PostgreSQL; H2 for tests; Flyway migrations |
| Authentication and security | Spring Security, JWT HS256, BCrypt |
| Testing | JUnit, Spring Boot Test, Vitest, Testing Library |
| Build tools | Maven wrapper, npm, Vite |
| DevOps | Vite development proxy; no Docker or CI configuration is currently provided |
| Version control and scanning | Git; optional Gitleaks hooks |

## API reference

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| POST | `/auth/login` | Authenticate and receive a JWT | Public |
| GET / PATCH | `/auth/me` | View or update permitted personal fields; email and role are read-only | Authenticated |
| POST | `/auth/logout` | Revoke the current account's existing sessions | Authenticated |
| POST | `/auth/change-password` | Change password and revoke existing sessions | Authenticated |
| GET | `/employees` | Search the employee selector | HR only; paged |
| GET | `/payslips/me` | List the current user's payslips | Authenticated |
| GET | `/payslips/{id}` | Read a payslip | Owner or HR |
| GET | `/payslips/{id}/explanation` | Explain persisted rule lines | Owner or HR |
| GET | `/payroll-runs` | List runs by creation time and ID, descending | HR only; paged |
| POST | `/payroll-runs` | Create a payroll run | HR only |

Example, with an illustrative placeholder rather than a real token:

```http
GET /payslips/42/explanation HTTP/1.1
Authorization: Bearer <JWT>
```

```json
{
  "payslipId": 42,
  "explanation": "ruleId=GROSS_SALARY_INPUT; label=Gross salary; inputs=grossSalary=3000.00; amount=3000.00"
}
```

A real response contains one explanation line for each stored payslip line. See [API details](docs/API.md).

## Getting started

### Prerequisites

Java 21, Node.js and npm, and a PostgreSQL server are required for the full application. The Maven wrapper downloads Maven. This repository currently has no Docker or GitHub Actions configuration.

To use an installed JDK 21 only in the current PowerShell session (without changing system settings), set the path to your own JDK directory:

```powershell
$env:JAVA_HOME = "C:\path\to\jdk-21"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
.\backend\mvnw.cmd -version
```


Clone the repository:

```sh
git clone https://github.com/MolkaGhammam/paylens.git
cd paylens
```

Create a PostgreSQL database and supply its JDBC URL, username and password through Spring datasource environment configuration. Supply `PAYLENS_JWT_SECRET` as a base64-encoded secret of at least 32 decoded bytes. The [root example](.env.example) lists JWT variable names without a secret. The backend does not automatically load environment files; export the values in your shell or provide them through your local tooling. Do not commit credentials.

### Backend

```sh
cd backend
./mvnw clean test
./mvnw spring-boot:run
```

On Windows PowerShell use `.\mvnw.cmd` in place of `./mvnw`. Flyway applies the schema migration on startup; Hibernate validates the schema.

### Optional fictional demo data

Activate the `dev` Spring profile and set `PAYLENS_DEMO_SEED_ENABLED=true`, plus `PAYLENS_DEMO_SEED_EMPLOYEE_PASSWORD`, `PAYLENS_DEMO_SEED_HR_PASSWORD` and `PAYLENS_DEMO_SEED_ADMIN_PASSWORD` in your local environment. Set your own throwaway passwords. The accounts are `demo.employee@example.com`, `demo.hr@example.com` and `demo.admin@example.com`. The seeder creates a fictional engine-calculated payslip and is disabled by default. Never enable the dev profile in production.

### Frontend

```sh
cd frontend
npm install
npm test
npm run build
npm run dev
```

Set `VITE_API_BASE_URL` using your local environment; [frontend/.env.example](frontend/.env.example) shows the development proxy path. The proxy works only with the Vite dev server and forwards `/api` to the local backend. A production same-origin deployment is not configured here.

## Local security hooks

With Gitleaks on your PATH, run `git config core.hooksPath scripts/hooks` from the repository root. The pre-commit hook scans staged changes; the pre-push hook scans all local Git refs. Hooks are local configuration and must be installed in each clone. A CI secret-scanning step is not currently configured.

## Repository structure

```text
backend/
  src/main/java/com/molka/paylens/
    account/ api/ auth/ payroll/ persistence/ service/ seed/
  src/main/resources/db/migration/   # Flyway V1-V3
  src/test/
  mvnw  mvnw.cmd  .mvn/wrapper/
frontend/
  src/
    App.tsx               # Routes only
    auth/                 # Session hook, token parsing, login dialog
    landing/              # Public landing page sections
    workspace/            # Payslips, HR payroll runs, account
    components/           # App shell and logo
    test/
  .env.example
scripts/hooks/             # Optional local Gitleaks hooks
docs/
  ARCHITECTURE.md  API.md  assets/
README.md  LICENSE
```

The calculation logic lives in `backend/src/main/java/com/molka/paylens/payroll/`; services connect it to persistence and API operations. `PayrollRule` is the single place that defines each rule's ID, label, kind and plain-language explanation.

## Roadmap

This is the second version of PayLens, and it is still being improved. Version 2 so far brings:

- **Separate workspaces per role.** Employees see their own pay, HR runs payroll, and administrators manage accounts and access without seeing anyone's salary.
- **Payslips explained step by step.** Gross salary, each deduction with what it is and how it was calculated, and take-home pay, written for people reading their first payslips.
- **Pay months.** Every payslip belongs to a month, employees can browse their history, and an employee cannot be paid twice for the same month.
- **Guided payroll for HR.** Choose a month, an employee and a salary, and see what the person will receive before confirming.
- **English, French and Arabic.** The whole interface, including the payslip explanations written by the server, switches language; Arabic is laid out right to left, amounts keep Western digits, and the French payroll term is shown next to English and Arabic terms.
- **A fictional demo company.** Nine people paid over six months, calculated by the engine and rebuilt every night.

Next: paying the whole team for a month in one step, a draft and review stage before payslips are published, verified and versioned payroll rules, and better testing and deployment tooling. Later ideas include simulation, PDF export and localization.

These are plans, not completed features. See the [V2 roadmap](docs/PAYLENS_V2_ROADMAP.md) and [product gap audit](docs/PRODUCT_GAPS.md) for details and limitations.

## About the author

> I built PayLens around a principle I believe is fundamental to software engineering: delivering a correct result is only part of the responsibility. Building systems that make their decisions understandable, traceable and trustworthy is equally important.
>
> Through this project, I wanted to explore how thoughtful architecture, business logic, security and testing can come together to make complex financial information more accessible to people.
>
> PayLens reflects my approach to engineering: understanding the problem before writing the solution, designing with purpose, and treating software quality as a responsibility rather than an afterthought.

**Molka Ghammam - Software Engineer**
[GitHub profile](https://github.com/MolkaGhammam)

## Disclaimer and license

PayLens is an educational and engineering demonstration using fictional data and simplified payroll rules. Illustrative rules, not Tunisian tax law. It is not intended for real payroll processing, tax calculations or legal compliance.

Released under the [MIT License](LICENSE).

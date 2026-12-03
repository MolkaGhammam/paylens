# PayLens 2.0 ? implementation roadmap

## Baseline and constraints

The v1 implementation uses Java 17 (not Java 21), Spring Boot, React, TypeScript and PostgreSQL. The current schema contains employees with email, password hash and role; payroll runs; payslips with two-decimal amounts; and rule lines with inputs. The application uses fictional rates, not Tunisian payroll law. A dev-only seeder creates three accounts and a single employee payslip. `main` remains the preserved v1 baseline; work occurs on `feature/paylens-v2`.

Preserve existing API behavior and tests unless a deliberate, documented migration is approved. Never relabel existing fictional calculations as Tunisian payroll. New capabilities must enforce authorization on the server. No release is legally certified or production-ready. No pushes without explicit approval.

## Product priority and visual direction

Prioritize a cohesive navy and royal-blue identity, login/logout, a secure personal account, an employee dashboard based on real data, an HR employee selector and payroll workflow, verified Tunisian calculations, explainable digital payslips and useful fictional demo data. No green UI accents, fabricated metrics or unsupported legal claims. Salary simulation, PDF, historical charts, Docker/CI and full French/English localization follow once the essentials are stable. Advanced administration, multi-tenancy, complex reporting, microservices and external AI are deferred unless justified.

## Phase 1 ? audit, design system, shell and account

- Audit code, schema, auth, accessibility, local runtime and existing workflows; record limitations and the causes that can be established from evidence.
- Establish responsive design tokens and reusable components. Build a role-aware application shell and premium login with real, working navigation. Preserve payslip and HR-run behavior.
- Add a current-user endpoint, personal profile, editing first name, last name, optional phone and English/French language preference; keep email and role read-only, change password, logout and expiration handling. Decide and test token invalidation and concurrent-session behavior; do not equate hiding controls or clearing browser state with server authorization.
- **Acceptance:** existing suites remain green; tests cover authenticated profile isolation, validation, password changes, logout and expiry; keyboard and responsive flows are reviewed; the dev app launches against a migrated database; manual steps and limitations are reported. No fabricated navigation or data.

## Phase 2 ? verified Tunisian payroll and historical integrity

- Define the precise supported tax-resident private-sector regime and payroll year with source citations, effective dates, assumptions and unresolved questions. Verify official law and CNSS sources; use secondary summaries for cross-checking, not as a substitute for legal verification.
- Design versioned, effective-dated rule metadata and a non-destructive Flyway migration for three-decimal TND amounts, calculation inputs and rule snapshots. Keep legacy v1 records identifiable and readable.
- Implement only verified employee/employer contribution, taxable-base, expense, IRPP, CSS, family and monthly-withholding rules; explicitly reject unsupported circumstances. Define exact rounding points and document uncertainty.
- **Acceptance:** independent worked examples and boundary tests pass; no use of floating-point arithmetic as the payroll authority; migrations preserve legacy data; old payslips never silently recalculate; explanations cite the exact rules applied. Legal assumptions are reviewed before any compliance claim.

## Phase 3 ? employee management and HR workflows

- Introduce fictional employee and employer profiles, employment and tax-relevant fields, departments, search, filters and paging. Use a searchable employee selector instead of raw IDs.
- Add period-aware preview, individual and batch generation, draft/publication lifecycle, duplicate prevention, transactional constraints, run details, history and CSV export. Generate all demo amounts through the engine.
- **Acceptance:** real database-derived data only; HR authorization and employee isolation tested; duplicate and concurrency cases tested; failed runs roll back; published records retain their calculation snapshot; seeded data covers the supported scope.

## Phase 4 ? employee dashboard and PayLens Explain

- Build employee dashboard, history and payslip details from actual stored data, with responsive and accessible charts only where sufficient data exists. Design honest empty/loading/error states.
- Show traceable, understandable rule explanations from stored calculation data, including bracket breakdown, legal source, version and dates where verified.
- **Acceptance:** cross-user access is denied; every displayed figure comes from the API; explanations agree with persisted inputs/outputs; keyboard and responsive tests pass; no fabricated metrics.

## Phase 5 ? simulation, export and administration

- After the essential workflows are stable, add a clearly marked non-persistent salary simulator using the verified engine and PDF export. Treat advanced administration and audit history as conditional rather than automatic scope; require a demonstrated need and approval before adding them.
- **Acceptance:** simulation creates no official records; exports are authorized and tested; historical calculations remain immutable. If administration or audit work is separately approved, enforce least privilege and test those actions server-side.

## Phase 6 ? localization, accessibility and operations

- Add English/French localization with an architecture ready for Arabic, Africa/Tunis dates and three-decimal TND display for the new model. Verify screen-reader, keyboard, contrast and responsive behavior.
- Add Docker/Compose and GitHub Actions only after application behavior is stable; document environment configuration and secrets. Update API, architecture, legal-rule references and real screenshots.
- **Acceptance:** supported language and time-zone behavior is tested; automated build/lint/test and secret scans pass; container setup is verified; documentation distinguishes implemented behavior, legal uncertainty and future work.

## Source-verification gate for Phase 2

Start with the Tunisian Ministry of Finance finance laws, the applicable JORT text and official CNSS publications, then cross-check secondary worked examples. Record the source URL, exact provision, publication/effective dates, verification date and supported regime per rule. Obtain specialist review where sources are ambiguous; do not implement assumptions as law. The source links in the project brief are starting points, not verified rule specifications.

## Known baseline gaps

- The HR form requires an internal employee ID; a missing ID becomes a generic 404. The precise cause of a particular manual failure cannot be established without the submitted ID and response.
- Only the demo employee has a seeded payslip; HR/admin accounts therefore correctly have no personal payslips in the baseline.
- Current JWTs have no server-side revocation mechanism. There is no current-user/profile endpoint, account editing, password change or application shell.
- At the v1 baseline, admin API access included reading any payslip. Phase 1 removes that blanket access; HR retains authorized access and non-HR users can read only their own payslips.
- Schema lacks names, periods, payroll publication state, employee status, rule versions and three-decimal monetary columns. These are later-phase changes, not existing capabilities.
- Local demo PostgreSQL and services are separate from the repository; credentials must stay outside Git.

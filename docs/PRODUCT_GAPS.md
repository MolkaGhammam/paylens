# PayLens product gap audit

Audit scope: repository on `feature/paylens-v2`, inspected locally. This assesses the supplied checklist; it does not establish regulatory compliance, ADP parity, security certification, or a production-readiness guarantee. **Done** means the stated item is supported by inspected repository evidence; **Partial** means only some parts are present or demonstrated; **Missing** means no implementation or document was found in the inspected repository. Framework defaults are not counted as verified deployment configuration. Documentation and test results can drift; rerun checks before publishing.

## A. Security

| Item | Status | Evidence and limitation |
|---|---|---|
| Login rate limiting or lockout with generic responses | Partial | `AuthService.login` and `ApiExceptionHandler.handleInvalidCredentials` provide generic invalid-credential responses; `README.md`, Security and privacy, states there is no rate limiting. No lockout implementation was found. |
| CSP, content-type, referrer and frame headers; production HSTS documentation | Partial | `SecurityConfiguration.securityFilterChain` uses Spring Security but has no explicit configuration for the requested header policy, and the README says deployment hardening is absent. Default framework headers were not verified by an HTTP response audit; CSP, referrer policy and production HSTS guidance are not documented. |
| Explicit configurable CORS origins | Missing | `SecurityConfiguration.securityFilterChain` has no CORS policy; `frontend/vite.config.ts` supplies a development proxy, not a configurable backend origin policy. |
| Short-lived access tokens and documented refresh/session strategy | Partial | `application.properties` sets a configurable 30-minute default; `AuthService.login` sets expiration; `SecurityConfiguration.jwtDecoder` validates session version. `App.tsx` stores the session in React state and `docs/ARCHITECTURE.md` documents reload logout and no refresh tokens. A refresh/session strategy beyond that limitation is not implemented. |
| Audit log for payroll and account changes without sensitive values | Partial | `PayrollRun` stores creation time and `PayrollRunService.createPayrollRun` creates runs, but no creator identity or audit log was found. `README.md`, Security and privacy, explicitly says there is no audit log. |
| Password minimum, strength check and generic errors | Partial | `PasswordChangeRequest` sets a 12-character minimum and `AccountService.changePassword` checks encoded-byte length; `AuthService` and `ApiExceptionHandler` provide generic login failures. No strength check was found. |
| Dependency/vulnerability scanning and Gitleaks in CI | Partial | `scripts/hooks/pre-commit` and `scripts/hooks/pre-push` include local Gitleaks checks. `README.md`, Local secret scanning, says the hooks are optional and no CI secret scanning is configured. No CI dependency scan was found. |
| Threat model, limits and protection of personal data in real deployment | Partial | `README.md`, Security and privacy and Limitations, and `docs/ARCHITECTURE.md`, Boundaries and trade-offs, document current controls and limits. No dedicated threat model or complete real-deployment data-protection plan was found. |
| ADR for moving JWT to OAuth 2.0 / OpenID Connect | Missing | `docs/ARCHITECTURE.md` describes existing HS256 trade-offs; no migration ADR was found in tracked documentation. Spring's OAuth resource-server dependency alone is not such a plan. |

## B. Engineering quality

| Item | Status | Evidence and limitation |
|---|---|---|
| GitHub Actions tests, lint, build, Gitleaks and dependency scan on push/PR | Missing | No `.github/workflows` directory was found; `README.md`, Technology stack, explicitly states there is no CI configuration. Local commands and hooks are not CI. |
| Docker/Compose for PostgreSQL, backend and frontend; Java 21 | Partial | `backend/pom.xml` declares Java 21 and `README.md`, Getting started, documents it. No Dockerfile or Compose configuration was found. |
| PostgreSQL integration tests with Testcontainers | Missing | `backend/src/test/resources/application.properties` uses H2 in PostgreSQL mode; `backend/pom.xml` has H2 test dependency but no Testcontainers dependency. |
| Coverage reports and minimum thresholds | Missing | `backend/pom.xml` has no JaCoCo plugin and `frontend/package.json` has no coverage script or threshold. |
| Optimistic locking and payroll-run idempotency | Missing | `PayrollRun` has an ID and creation time but no version field; `PayrollRunService.createPayrollRun` saves a new run and has no idempotency key handling. No implementation was found elsewhere in the inspected code. |
| RFC 7807 problem details and API versioning | Partial | `ApiExceptionHandler` and `SecurityConfiguration.writeSecurityError` provide a custom `ApiErrorResponse`; `docs/API.md` documents existing paths. They are not RFC 7807 problem details, and no API versioning was found. |
| Generated OpenAPI / Swagger UI | Missing | `backend/pom.xml` has no OpenAPI dependency; `docs/API.md` is manually maintained. |

## C. Operability

| Item | Status | Evidence and limitation |
|---|---|---|
| Secured Actuator health and readiness | Missing | `backend/pom.xml` has no Actuator dependency and no health/readiness configuration was found. |
| Structured logging and request correlation ID | Missing | No request correlation-ID filter or structured logging configuration was found in `backend/src/main` or `application.properties`. |
| Micrometer metrics and a runbook | Missing | No Micrometer application configuration or operations runbook was found in the project files. |
| Environment-based configuration documented | Partial | `.env.example`, `backend/src/main/resources/application.properties`, `frontend/.env.example`, and `README.md`, Getting started, document environment-based JWT, database and frontend configuration. A full deployment-specific configuration guide is not present. |

## D. Product completeness

| Item | Status | Evidence and limitation |
|---|---|---|
| Verified Tunisian engine or honest illustrative-rules label | Done | The requested **alternative** is satisfied: `App.tsx` labels the walkthrough and tax ladder "Illustrative rules, not Tunisian tax law," and `README.md`, Limitations, repeats it. The engine is explicitly fictional (`PayrollRulesEngine`, `application.properties`) and the verified Tunisian engine is **not implemented**; `docs/TUNISIAN_PAYROLL_SOURCES.md` records unverified findings. |
| Payroll lifecycle: draft, review, publish; only published payslips visible | Missing | `PayrollRun` contains no lifecycle status; `PayrollRunService.createPayrollRun` immediately stores payslips, and `PayslipService.getForEmployee` queries by employee without a published-state filter. |
| Payslip PDF export | Missing | No PDF export endpoint, UI action, or PDF generation dependency was found in `backend/pom.xml`, `frontend/package.json`, or payslip components. |
| English and French interface | Partial | `Employee.preferredLanguage`, `AccountService` and `ProfileView` store/edit a language preference. `AppShell` and `PayslipView` contain English UI strings; no translation system was found. |
| Accessibility pass: keyboard, contrast, screen-reader labels | Partial | `App.tsx` has a skip link, tab roles, keyboard handlers and reduced-motion support; `frontend/scripts/check-contrast.mjs` checks a declared set of token pairs. A full browser keyboard, all-color contrast and screen-reader pass is not documented. |
| Friendly empty, loading, error and 404 states; responsive layouts | Partial | `PayslipView` provides loading, empty and error messages; `App.tsx` provides an unknown-route page; `App.css` has responsive rules. Coverage and usability across all flows and required viewport widths have not been fully verified. |
| Employee directory with meaningful fictional data | Partial | `EmployeeDirectoryService` implements HR search and `DemoDataSeeder` seeds fictional accounts and one payslip when explicitly enabled in the dev profile. A richer populated directory is not established by the seed. |

## E. Presentation

| Item | Status | Evidence and limitation |
|---|---|---|
| README: architecture diagram, security model, one-command run, current screenshots, demo GIF, limits | Partial | `README.md` contains a Mermaid architecture diagram, security notes, limitations and screenshots. It says screenshots show the v1 baseline and need fresh review; there is no one-command setup or demo GIF in the inspected repository. |
| Architecture and API docs tracked in Git | Done | `git ls-files` includes `docs/ARCHITECTURE.md` and `docs/API.md`; the updated `.gitignore` permits top-level docs Markdown. Their contents still need maintenance as behavior changes. |
| ADRs for HS256, BigDecimal, owner-scoped lookups, identical 404 and rounding | Partial | `README.md`, Engineering decisions and Security and privacy, and `docs/ARCHITECTURE.md`, Boundaries and trade-offs, explain several trade-offs; `docs/TUNISIAN_PAYROLL_SOURCES.md` records the future rounding decision. No dedicated ADR set for all listed decisions was found. |
| "How this was built" section written by owner | Missing | `README.md` has a short personal project statement and engineering decisions, but no identified owner-written "How this was built" section. Authorship cannot be established from text alone. |

## F. Optional, only if time

| Item | Status | Evidence and limitation |
|---|---|---|
| Asynchronous payroll run processing and status | Missing | `PayrollRunService.createPayrollRun` calculates synchronously in a transaction; `PayrollRun` has no queued/processing/completed status. |
| AWS deployment guide | Missing | No AWS deployment guide was found in the tracked documentation. |
| Small end-to-end smoke test | Missing | `frontend/package.json` runs Vitest with jsdom; backend tests exercise Spring integration. No browser end-to-end smoke-test configuration was found. |

## Recommended milestones

Estimates are rough relative sizes, not calendar commitments. **Public push** here means publishing source for a portfolio, not deploying the application for real payroll or personal data.

1. **Public-source safety and presentation ? small.** Re-run history and staged secret scans; review ignored and already-tracked screenshots for private data; keep fictional-rules and non-production warnings clear; update stale README screenshots and test claims; have the owner write the build story. These checks are necessary before a public push. Do not remove tracked screenshots or rewrite history without a separate decision.
2. **Repeatability and focused security ? large.** Add CI for existing tests, lint, build, secret and dependency checks; a Java 21 Compose setup; a small real-PostgreSQL test; and targeted security work such as login throttling and an explicit deployment-origin/header policy. CI and a basic secret/dependency review are recommended before a public push; throttling, production headers, deployment configuration and database validation are necessary before a public-facing deployment, not proof of legal readiness.
3. **Coherent payroll workflow ? large.** Prioritize draft/review/publish and published-only employee visibility, idempotency/concurrency safeguards, clear states, and an actual keyboard, contrast, responsive and screen-reader review. Required before inviting real payroll users; for a source-only portfolio, clearly document the limitation and avoid real data.
4. **Sourced Tunisian engine ? large and source-dependent.** Proceed only after the owner verifies official sources, effective dates, the CNSS conflicts, rounding, and the approved scope in `docs/TUNISIAN_PAYROLL_SOURCES.md`. Implement versioned rules, three-decimal migration, separate employer contribution and worked-example/boundary tests. This is required before claiming Tunisian payroll calculations, not before publishing a clearly fictional demo.

Defer asynchronous processing, AWS guidance, broad administration, advanced metrics, PDF export and full localization until there is a demonstrated need. They add scope without resolving the current core trust and calculation gaps. A small end-to-end smoke test is useful after the main workflows stabilize; add it earlier only if it fits the agreed scope.

The user-suggested order emphasizes security/CI and local reproducibility first, then workflow and the sourced engine. This plan keeps that dependency order while moving a small public-source hygiene review ahead of feature work. All implementation requires separate approval.

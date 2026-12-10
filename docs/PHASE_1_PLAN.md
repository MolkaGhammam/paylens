# Paylens: Phase 1 plan

## Goal and demo story

Phase 1 makes December 2026 payroll real: the screens built in Phase 0 stop reading fixtures and run on a real API, real sign-in and a tested payroll engine. It adds no new screens and no features beyond the 9 user stories.

**The 3-minute demo Phase 1 must support, on real data:**

1. Leila (payroll admin) signs in and opens the December 2026 run. Step 1 shows "5 of 6 ready": Sarra Mejri has no family situation.
2. Karim (HR) opens Sarra's record, adds her family situation and her raise from 1,700.000 to 1,850.000 from 1 December.
3. Leila checks again (6 of 6), calculates: total net 11,419.432, +104.279 compared with November. She approves.
4. Amira signs in. Her December payslip is now visible. She opens "Why?" on IRPP and sees the rule version 2026.1, the inputs and the formula, in French or Arabic.

**Phase 1 is done when** this demo runs end to end against PostgreSQL, every acceptance criterion below is an automated test that passes, CI is green, and no Phase 1 screen reads fixture data any more.

## Decisions settled before coding

The open items from the product plan are now closed, except two legal points to confirm before the demo.

| Topic | Decision | Why |
| --- | --- | --- |
| Rounding (ADR-0008) | Calculate at full precision with `BigDecimal`. Round each payslip line once, to the millime (3 decimals), `HALF_UP`. Net = gross minus the rounded lines. | It reproduces every reference number exactly: 2,161.884, 2,175.843, 406.440 and Amira's October 2,037.628. |
| First period | December 2026. October and November 2026 are seeded as approved runs, calculated by the engine. | Compare-with-last-month and run history need real earlier months. |
| Year 2027 | Not supported in Phase 1. Opening a 2027 run is refused with "no rule version for 2027-01". | The 2026 finance law sets CSS for 2026 only. The 2027 rate is unknown, so the plan's "1% from 2027" is removed. |
| Rule version | One version, `2026.1`, valid 1 Jan to 31 Dec 2026, holding every rate and bracket as data. | A rate change becomes a new row, not new code. |
| Salary changes | Salaries are stored with a `valid_from` date. The run uses the salary valid on the first day of the period. | Amira's November raise and Sarra's December raise are real payroll events, not edits that rewrite history. |
| Ready for payroll | An employee is ready when they are active in the period and have a salary and a family situation. | This is the "5 of 6 ready" check in step 1 of the run. |
| Sign-in | Username and password, BCrypt, a JWT valid for 8 hours. 4 seeded users: Amira, Karim, Leila, Sami. | Simple, standard and testable. Sami's screens stay read-only. |
| Errors | The API returns RFC 7807 problem details with a code (`RUN_ALREADY_EXISTS`). The frontend translates the code. | The rule of "codes, not sentences" from Phase 0. |

**Official sources to cite in the README and ADRs**

- IRPP scale: [Loi n° 2024-48 du 9 décembre 2024](https://jibaya.tn/wp-content/uploads/2024/12/Loi2024_48.pdf) (finance law for 2025), article 36, amending article 44 of the IRPP and IS code. Published in the JORT on 10 December 2024, applies to income from 1 January 2025.
- CSS 0.5% for 2026: finance law for 2026, article 87, limited to 2026 ([Business News](https://businessnews.com.tn/2025/12/24/contribution-sociale-solidaire-qui-paie-combien-et-jusqua-quand/1379974/), [La Presse](https://www.lapresse.tn/2025/12/05/tunisie-ce-quil-faut-savoir-sur-la-taxe-temporaire-de-05-pour-les-caisses-sociales/)).
- CNSS rates, professional expenses and family deductions: [PwC Tax Summaries](https://taxsummaries.pwc.com/Tunisia/Individual/Taxes-on-personal-income), last reviewed June 2026.

**To confirm before the demo** (they don't block coding, because they are data in rule version 2026.1):

- [ ] Whether the 5,000 TND CSS exemption still applies in 2026. Press coverage of article 87 doesn't say.
- [ ] The article numbers in the IRPP code for professional expenses and family deductions.

## Data model

Phase 1 adds 9 tables on top of Phase 0's `company`, `pay_period` and `rule_version`. Every amount is `NUMERIC(15,3)`, every rate `NUMERIC(7,6)`, and each table comes with one Flyway migration.

| Table | Main columns | Notes |
| --- | --- | --- |
| `app_user` | username, password\_hash, role, employee\_id, locale | Roles: `EMPLOYEE`, `HR`, `PAYROLL`, `ADMIN` |
| `employee` | number, first\_name, last\_name, hire\_date, end\_date, marital\_status, head\_of\_household, children | `marital_status` null = not ready |
| `salary` | employee\_id, monthly\_gross, valid\_from | One row per change, never updated |
| `rule_parameter` | rule\_version\_id, code, value | `CNSS_EMPLOYEE_RATE` 0.0968, `CNSS_EMPLOYER_RATE` 0.1707, `PRO_EXPENSES_RATE` 0.10, `PRO_EXPENSES_CAP` 2000, `HEAD_OF_HOUSEHOLD` 300, `CHILD` 100, `CHILD_MAX` 4, `CSS_RATE` 0.005, `CSS_THRESHOLD` 5000 |
| `irpp_bracket` | rule\_version\_id, lower\_bound, upper\_bound, rate | 8 rows for 2026 |
| `payroll_run` | period, status, opened\_by, opened\_at, approved\_by, approved\_at | Status: `DRAFT`, `CALCULATED`, `APPROVED`. One run per period (unique) |
| `payslip` and `payslip_line` | Payslip: run\_id, employee\_id, rule\_version\_id, gross, net, employer\_cost, calculated\_at. Line: payslip\_id, code, section, amount, inputs (JSONB) | Written at calculation time, read as is, never recalculated |
| `run_event` | run\_id, type, user\_id, at | `OPENED`, `CALCULATED`, `BACK_TO_DRAFT`, `APPROVED` |

The seed migration loads the 6 employees, salaries and users of the prototype story, then a startup seeder (profile `demo` only) opens, calculates and approves October and November 2026 through the real services, and opens December as a draft.

## Payroll engine

The engine is one small, pure Java class with no Spring, no database and no HTTP: it takes an employee's pay inputs and a rule version, and returns payslip lines. It is written test-first, starting with the worked example.

**Calculation, per employee and per month** (r = round to 3 decimals, `HALF_UP`, applied only where shown):

1. `CNSS_EMPLOYEE` = r(gross × 9.68%)
2. Annual after CNSS = (gross − CNSS\_EMPLOYEE) × 12
3. Professional expenses = min(10% × annual after CNSS, 2,000)
4. Family deduction = 300 if head of household + 100 × min(children, 4)
5. Annual taxable = max(0, annual after CNSS − professional expenses − family deduction)
6. `IRPP` = r(annual scale applied to annual taxable ÷ 12)
7. `CSS` = 0 if annual taxable ≤ 5,000, else r(annual taxable × 0.5% ÷ 12)
8. `NET_PAY` = gross − CNSS\_EMPLOYEE − IRPP − CSS
9. `CNSS_EMPLOYER` = r(gross × 17.07%), `EMPLOYER_COST` = gross + CNSS\_EMPLOYER

Each line stores its inputs (for IRPP: annual taxable, professional expenses, family deduction, brackets used). That is what "Why?" shows later, with no recalculation.

**Reference tests** (all checked against this exact rule):

| Case | Gross | IRPP | CSS | Net | Employer cost |
| --- | --: | --: | --: | --: | --: |
| Single, no children | 3,000.000 | 535.001 | 12.715 | 2,161.884 | 3,512.100 |
| Head of household, 2 children | 3,000.000 | 521.251 | 12.506 | 2,175.843 | 3,512.100 |
| Single, under the CSS threshold | 450.000 | 0.000 | 0.000 | 406.440 | 526.815 |
| Amira, October (single) | 2,800.000 | 479.521 | 11.811 | 2,037.628 | 3,277.960 |
| Sarra, November (single) | 1,700.000 | 199.641 | 6.909 | 1,328.890 | 1,990.190 |
| Sarra, December (single) | 1,850.000 | 230.230 | 7.521 | 1,433.169 | 2,165.795 |

Sarra's two months differ by exactly 104.279, the December increase shown in the prototype, so the story and the engine agree.

## API

The API has 16 endpoints, each mapped to one story and one screen. All return codes and numbers, never sentences, and amounts as strings with 3 decimals (`"2161.884"`).

| Method and path | Role | Story | Screen |
| --- | --- | --- | --- |
| `POST /api/auth/login` | Anyone | US-01 | Sign in |
| `GET /api/me` | Signed in | US-01 | Header, routing |
| `GET /api/employees` | HR | US-02 | Employees |
| `POST /api/employees` | HR | US-02 | Add an employee |
| `GET /api/employees/{id}` | HR | US-02 | Employee to fix |
| `PUT /api/employees/{id}` | HR | US-02 | Employee to fix |
| `POST /api/employees/{id}/salaries` | HR | US-02 | Employee to fix |
| `GET /api/runs` | Payroll | US-03 | Payroll runs |
| `POST /api/runs` | Payroll | US-03 | Payroll runs |
| `GET /api/runs/{period}` | Payroll | US-03, US-04 | Run, step 1 and 2 |
| `POST /api/runs/{period}/calculate` | Payroll | US-04 | Run, step 2 |
| `POST /api/runs/{period}/approve` | Payroll | US-05 | Run, step 3 |
| `GET /api/runs/{period}/events` | Payroll | US-08 | History |
| `GET /api/me/payslips` | Employee | US-06 | Home |
| `GET /api/me/payslips/{period}` | Employee | US-06, US-07, US-09 | Payslip |
| `GET /api/employees/{id}/payslips/{period}` | HR, Payroll | US-06 | Employee to fix |

`GET /api/runs/{period}` returns the run status, the readiness check (`readyCount`, `total`, and each blocked employee with a reason code such as `FAMILY_SITUATION_MISSING`) and, once calculated, the totals and the comparison with the previous period. The payslip response includes its lines with stored inputs, the rule version, and `previous` (last month's net and the difference).

## Stories in build order

Phase 1 is 12 small pull requests, one per row, each branched from `rebuild/v2-foundation` and merged back into it. Each one leaves the app working: a screen switches from fixtures to the real API only in the PR that builds its endpoint.

| # | Branch | Delivers | Key tests |
| --- | --- | --- | --- |
| 1 | `feature/us-01-sign-in` | Login, JWT, `/api/me`, role-based routes; the sign-in screen goes live | Wrong password refused; employee gets 404 on another's payslip; HR gets 403 on approve |
| 2 | `feature/payroll-engine` | The pure engine and rule version 2026.1 as data | The 6 reference cases above |
| 3 | `feature/us-02-employees` | Employees, salaries with `valid_from`, seed of the 6 story employees; HR screens go live | Gross > 0 with at most 3 decimals; messages in 3 languages; no edit inside an approved period |
| 4 | `feature/us-03-open-run` | Open a run, readiness check; runs list and run step 1 go live | Second run for the same period refused; 2027 refused; Sarra blocks with `FAMILY_SITUATION_MISSING` |
| 5 | `feature/us-04-calculate` | Calculate, totals, back to draft on employee edit; run step 2 goes live | Totals match the engine; recalculating replaces, never duplicates |
| 6 | `feature/us-05-approve` | Approve and lock; run step 3 goes live | Recalculate and edit refused after approval; approver and time stored |
| 7 | `feature/demo-seed` | October and November approved, December draft, through the real services | November total net 11,315.153 |
| 8 | `feature/us-08-history` | Run events; history screen goes live | Opened, calculated, approved, with user and time, in order |
| 9 | `feature/us-06-payslip` | Payslips by month and the payslip; employee screens go live | Unapproved payslips invisible to employees; 3 decimals in each locale; Arabic RTL |
| 10 | `feature/us-07-explain` | "Why?" from stored inputs | Rule name, version 2026.1, valid-from date, inputs and formula in the user's language; no recalculation |
| 11 | `feature/us-09-compare` | Compare with last month, on the payslip and the run | Amira November: +124.256 vs October; December run: +104.279 vs November |
| 12 | `release/phase-1` | README, ADR-0008, demo script, tag `v0.1.0`, unused fixtures deleted | The 3-minute demo runs on a fresh `docker compose up` |

Later-phase screens (My details, Rules, Users, Company) keep their Phase 0 fixtures and stay read-only. Reading the Rules screen from `rule_parameter` is a 30-minute bonus, allowed only at the end.

## Code quality rules and definition of done

The code must read like a careful senior wrote it: short, plain and with nothing extra. These rules go into the Claude Code prompt word for word.

- **Small.** Methods under about 20 lines, classes under about 150, React components under about 150. If something grows past that, split it by meaning, not mechanically.
- **Plain Java.** Records for DTOs and values, package by feature (`auth`, `employee`, `payroll/engine`, `payroll/run`, `payslip`). No interface with a single implementation, no mapper library, no Lombok, no generic "base" classes.
- **Plain React.** One `api.ts` fetch helper, one small hook per resource, no global state library. Shared components from Phase 0 are reused, never duplicated.
- **No noise.** No comments that repeat the code, no commented-out code, no TODOs, no `console.log`, no unused files or dependencies. A comment explains *why*, only when the code can't.
- **Screens stay the prototype.** Switching a screen to the API changes its data source, not its look. No new text, icons, colours or panels. Loading and error states use the same calm style, in 3 languages.
- **Tests that prove the story**, named after the acceptance criterion they cover (`approveIsForbiddenForHr`).

**Definition of done, per PR:** the acceptance criteria pass as automated tests, the screen works in EN, FR and AR (RTL) and matches its prototype, CI is green, and the README or an ADR is updated when a decision changed. Claude Code stops after each PR with a 5-line summary, and Rami reviews and merges before the next one starts.

# Paylens: Product plan

_Exported from the "Paylens: Product plan" doc, 9 December 2026. Source of truth for scope._

## Problem and vision

Paylens calculates monthly Tunisian payroll for a small company and explains every line of every payslip, in English, French and Arabic.

**The problem.** A Tunisian employee receives a payslip with a gross salary, a CNSS deduction, an IRPP deduction and a net amount. Most employees cannot say how those numbers were produced, and HR often answers the same questions every month. Small companies frequently run payroll in spreadsheets, where a wrong formula goes unnoticed and nobody can say which rate was used in March last year.

**The vision.** Every amount on a payslip can be traced to the rule that produced it, the inputs it used, and the version of the law in force for that pay period. Once a payroll run is approved, it never changes silently.

**What makes it credible to a payroll employer.** It models real payroll concepts (pay periods, a payroll run lifecycle, employee and employer contributions, effective-dated rules, an audit trail) rather than a single formula. It uses real, simplified Tunisian rules, cited and dated, instead of fictional rates.

**What Paylens is not.** It is not a certified payroll product, a CNSS filing tool or tax advice. The plan states this once, in the README, and nowhere else.

## Personas

Three roles cover Phase 1; each sees only what their job needs.

| Persona | Job to be done | Sees | Can do | Top question |
| --- | --- | --- | --- | --- |
| Employee (Amira, accountant) | Understand and trust their pay | Their own payslips only | Read payslips and explanations | "Why is my net lower than last month?" |
| HR officer (Karim) | Keep employee data correct | All employees' records and payslips | Create and edit employees, contracts and salaries | "Is everyone's data ready before the run?" |
| Payroll administrator (Leila) | Produce correct payroll every month | Runs, results, rule tables | Open, calculate, review, approve and lock runs; maintain rule versions | "Can I prove this payslip used the right 2026 rates?" |

In a small company, one person often holds both HR and payroll roles. Paylens keeps them as separate permissions so that a company can split them later, and so that the person who edits salaries is not forced to be the person who approves the run (segregation of duties).

A fourth role, **System admin (Sami)**, manages users, roles and company settings. Its screens exist in the prototype and are marked "later phase".

## Tunisian payroll in one page

A Tunisian private-sector salary goes from gross to net through three withholdings: CNSS, IRPP and CSS. Rates below are as published by PwC Tax Summaries, last reviewed 29 June 2026, and must be re-checked against the finance law before each new year.

| Item | Who pays | Rate or rule (2026) | Base |
| --- | --- | --- | --- |
| CNSS, employee share | Employee | 9.68% (9.18% + 0.5% unemployment fund) | Gross salary |
| CNSS, employer share | Employer | 17.07% (16.57% + 0.5%) | Gross salary |
| Professional expenses | Deduction | 10% of salary after CNSS, capped at 2,000 TND a year | Annual salary after CNSS |
| Family deductions | Deduction | Head of household 300 TND; 100 TND per child, first four children | Annual |
| IRPP | Employee | Progressive: 0% to 5,000; 15% to 10,000; 25% to 20,000; 30% to 30,000; 33% to 40,000; 36% to 50,000; 38% to 70,000; 40% above | Annual taxable income |
| CSS (solidarity) | Employee | 0.5% in 2026 (1% from 2027); exempt if annual taxable income is 5,000 TND or less | Annual taxable income |

**Three details that separate real payroll from a demo.**

1. **The dinar has three decimals.** 1 TND = 1,000 millimes, so every amount is stored and shown with 3 decimals (290.400, not 290.40).
2. **IRPP is annual, withheld monthly.** Payroll annualises the monthly taxable salary (× 12), applies the annual scale, then divides by 12.
3. **Family situation changes tax.** Two employees with the same gross get different nets. The employee record must hold marital status and dependent children.

**Worked example: gross 3,000.000 TND a month, single, no children.**

| Step | Calculation | Monthly (TND) |
| --- | --- | ---: |
| Gross salary | | 3,000.000 |
| CNSS employee | 3,000.000 × 9.68% | 290.400 |
| Salary after CNSS | 3,000.000 − 290.400 | 2,709.600 |
| Annual taxable income | 2,709.600 × 12 = 32,515.200, minus professional expenses capped at 2,000 | 30,515.200 a year |
| IRPP | Annual tax 6,420.016 ÷ 12 | 535.001 |
| CSS | 30,515.200 × 0.5% ÷ 12 | 12.715 |
| **Net to pay** | 3,000.000 − 290.400 − 535.001 − 12.715 | **2,161.884** |
| CNSS employer | 3,000.000 × 17.07% | 512.100 |
| **Employer cost** | 3,000.000 + 512.100 | **3,512.100** |

This table becomes the first automated test of the engine (Phase 1).

Open questions to verify before coding Phase 1: the rounding rule CNSS and the tax administration expect per line; the employer work-accident rate and the TFP and FOPROLOS employer taxes, which Phase 1 leaves out.

Sources: [PwC, taxes on personal income](https://taxsummaries.pwc.com/Tunisia/Individual/Taxes-on-personal-income) · [PwC, income determination](https://taxsummaries.pwc.com/tunisia/individual/income-determination) · [PwC, deductions](https://taxsummaries.pwc.com/Tunisia/Individual/Deductions) · [PwC, other taxes (CNSS)](https://taxsummaries.pwc.com/tunisia/individual/other-taxes) · [La Presse, CSS 2026](https://www.lapresse.tn/2026/01/14/contribution-sociale-de-solidarite-nouvelles-modalites-confirmees-pour-lannee-2026/)

## Foundations (Phase 0)

Phase 0 produces no payroll feature; it fixes the decisions that are expensive to change later. Each decision below gets a one-page Architecture Decision Record (ADR) in `docs/adr/`.

| Area | Decision | Why it matters |
| --- | --- | --- |
| Repository | One folder each for `backend/` and `frontend/`, same stack as before | One place for issues, CI and docs |
| Money | `BigDecimal` with scale 3 in Java; `NUMERIC(15,3)` in PostgreSQL; currency stored next to every amount | TND has 3 decimals; no floats anywhere |
| Rounding | One `Money` helper owns rounding; the rule is written in an ADR | Rounding scattered in many places is the most common payroll bug |
| Pay period | A period is a calendar month (`2026-12`), stored as its own entity | Everything in payroll hangs off the period |
| Dates and rules | Every rate table has `valid_from` and `valid_to` | A 2026 payslip must still recalculate with 2026 rates in 2027 |
| Languages | English, French, Arabic from the first screen; Arabic renders right-to-left | Adding RTL late means rewriting layouts |
| Translations | The backend returns codes (`CNSS_EMPLOYEE`); the frontend owns the words in three files | Rule names and labels stay translatable |
| Numbers on screen | Formatted per locale with the browser's `Intl.NumberFormat` | French writes 2 161,884; English 2,161.884 |
| Local setup | `docker compose up` starts PostgreSQL; a seed script loads fictional employees | Anyone can run it in 5 minutes |
| Quality gates | GitHub Actions runs backend and frontend tests on every pull request | A green badge replaces "no CI status is claimed" |
| Way of working | One GitHub issue per user story; one branch and pull request per issue; the PR links the acceptance criteria | This is how consulting delivery teams work |

**Definition of done, for every story.** The acceptance criteria pass as automated tests. The screen works in all three languages, including Arabic RTL. The PR is merged with CI green. The README or an ADR is updated if behaviour or a decision changed.

**Phase 0 is done when** a "hello" page shows in EN, FR and AR (RTL), reads one row from PostgreSQL through the API, and CI is green on the first pull request.

## Phase 1: one correct monthly payroll

Phase 1 delivers one thin slice end to end: HR enters employees, the payroll administrator runs, checks and approves December 2026 for the whole company, and each employee reads and understands their payslip in their language. Nothing else.

**In scope.** One fictional company. Monthly salaried employees on a fixed gross salary, full month worked. CNSS, IRPP, CSS, professional expenses and family deductions. Employee and employer contributions. The run lifecycle below. Three roles. Three languages.

**Run lifecycle (Phase 1): Draft → Calculated → Approved.** Editing an employee sends a calculated run back to Draft; once approved, nothing changes it except a correction run, which comes in Phase 3.

**User stories and acceptance criteria.** Each story becomes one GitHub issue; each criterion becomes at least one automated test.

1. **US-01 Sign in by role.** As any user, I sign in and see only what my role allows.
   - An employee who requests another employee's payslip gets the same "not found" response as for a missing payslip.
   - Only the payroll administrator can approve a run; an HR officer who tries gets "forbidden".
2. **US-02 Maintain employees.** As an HR officer, I create and edit an employee: name, employee number, hire date, monthly gross salary, marital status, number of dependent children.
   - Gross salary must be greater than zero, with at most 3 decimals.
   - Validation messages appear in the user's language.
   - An employee cannot be edited while they are in an approved run's period (they can after, for the next period).
3. **US-03 Open a payroll run.** As the payroll administrator, I open the run for a period (December 2026).
   - The run includes every employee active during the period.
   - Opening a second run for the same period is refused.
4. **US-04 Calculate.** As the payroll administrator, I calculate the run and see a summary: headcount, total gross, total net, total employer cost.
   - Single, no children, gross 3,000.000 → net 2,161.884, employer cost 3,512.100.
   - Head of household, 2 children, gross 3,000.000 → IRPP 521.251, CSS 12.506, net 2,175.843.
   - Gross 450.000, single → annual taxable 4,389.552, IRPP 0.000, CSS 0.000 (under the 5,000 threshold), net 406.440.
   - Recalculating after an employee edit replaces the previous results; nothing is duplicated.
5. **US-05 Approve and lock.** As the payroll administrator, I approve a calculated run.
   - After approval, recalculation and employee edits for that period are refused.
   - The run records who approved it and when.
6. **US-06 Read my payslip.** As an employee, I see my payslip for an approved period.
   - Lines are grouped: earnings, employee deductions, net to pay, then "paid by your employer".
   - Every amount shows 3 decimals in the format of the chosen language; Arabic reads right to left.
   - Payslips of runs not yet approved are invisible to employees.
7. **US-07 Explain a line.** As an employee, I open "Why?" on any line.
   - It shows the rule name, the rule version and its valid-from date, each input with its value, and the formula in words, all in my language.
   - The explanation is read from what was stored at calculation time, never recalculated.
8. **US-08 Audit trail.** As the payroll administrator, I see the history of a run: opened, calculated, approved, with user and time.
9. **US-09 Compare with last month** (added after the prototype review). As an employee, my payslip shows the difference with the previous month and the reason (for example, a raise).

**Out of scope for Phase 1** (each is a later phase, not a forgotten detail): bonuses, overtime and allowances; absences and mid-month hires; corrections after approval; PDF payslips; CNSS and tax declarations; several companies; bank transfer files; work-accident rate, TFP and FOPROLOS; system admin screens; employee "My details"; payroll "Rules" editing.

## Roadmap

Six phases (0 to 5), each ending with a working, demonstrable product; a phase starts only when the previous one is done. Every phase closes with the same gate: a short demo video, a tagged release, fresh README screenshots, and a one-paragraph "what I learned" note. Phase 5 (importing and validating a client's data) is built for consulting interviews.


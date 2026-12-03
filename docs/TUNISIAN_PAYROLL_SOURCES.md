# Tunisian payroll sources and implementation plan

**Status: all findings below are UNVERIFIED.** The figures are supplied for investigation, not confirmed legal rules. Do not implement them until the owner verifies the official sources, applicable dates, legal references, and worked example and approves the plan. The current PayLens engine and demo still use fictional rules.

Source links, exact effective dates, and legal references are blank where they were not provided. Add official links and citations; do not infer missing information. Amounts are in TND where applicable.

## IRPP annual scale

The following eight brackets are described as findings from the 2025 Finance Law. Confirm the exact effective date and whether the 2026 Finance Law (Loi 2025-17) changes the scale.

| Rule / annual income band | Value | Official source link | Effective date | Status | Notes / legal reference |
|---|---|---|---|---|---|
| 0-5,000 | 0% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 5,000-10,000 | 15% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 10,000-20,000 | 25% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 20,000-30,000 | 30% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 30,000-40,000 | 33% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 40,000-50,000 | 36% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| 50,000-70,000 | 38% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |
| Above 70,000 | 40% | To fill | 2025; exact date to confirm | UNVERIFIED | 2025 Finance Law; provision to fill |

## Deductions, CSS, contributions, and withholding

| Rule | Value | Official source link | Effective date | Status | Notes / legal reference |
|---|---|---|---|---|---|
| Professional expenses | 10% of income after social contributions, capped at 2,000 per year | To fill | To fill | UNVERIFIED | Confirm calculation, eligibility, cap, and legal provision |
| Family head | 300 | To fill | To fill | UNVERIFIED | Confirm period, eligibility, interaction with other deductions, and legal provision |
| Children | 100 per child for the first four | To fill | To fill | UNVERIFIED | Confirm period, eligibility, interaction with other deductions, and legal provision |
| Disabled child | 2,000 | To fill | To fill | UNVERIFIED | Confirm period, eligibility, interaction with other deductions, and legal provision |
| Student child | 1,000 | To fill | To fill | UNVERIFIED | Confirm period, eligibility, interaction with other deductions, and legal provision |
| CSS for IRPP-scale taxpayers | 0.5% | To fill | 2026; exact date to confirm | UNVERIFIED | Confirm base, applicability, and legal provision |
| CSS at net annual income of 5,000 or less | 0% | To fill | 2026; exact date to confirm | UNVERIFIED | Confirm threshold, income definition, applicability, and legal provision |
| Employee CNSS | **CONFLICT: 9.18% or 9.68%** | To fill: official cnss.tn source | To fill | UNVERIFIED | Leave unresolved until owner confirms regime, effective date, and legal reference |
| Employer CNSS | **CONFLICT: 16.57% or 17.07%** | To fill: official cnss.tn source | To fill | UNVERIFIED | Separate from employee deductions; leave unresolved until owner confirms regime, effective date, and legal reference |
| Monthly withholding method | Annual tax divided by 12 | To fill | To fill | UNVERIFIED | Confirm method, assumptions, and legal provision |
| Future rule changes | Rules may change in January 2027 | To fill | January 2027 possibility; unconfirmed | UNVERIFIED | Do not assume a change; select rules by verified effective dates |

## Worked example to use as the first test

**UNVERIFIED PwC sample. Valid for use only if the employee CNSS rate of 9.68% is confirmed for the applicable regime and period.** The user supplied the following values; the PwC link, legal sources, dates, definitions, and rounding method still need verification.

| Item | Supplied value | Source link | Effective date | Status | Notes |
|---|---|---|---|---|---|
| Monthly gross | 2,000 | PwC sample link to fill | To fill | UNVERIFIED | Confirm currency and period in source |
| Employee CNSS | 9.68% | PwC sample and official source links to fill | To fill | UNVERIFIED | Use only if this conflicting rate is confirmed |
| Family situation | Family head; 2 children | PwC sample link to fill | To fill | UNVERIFIED | Confirm eligibility and deduction treatment |
| Taxable income | 19,176.80 | PwC sample link to fill | To fill | UNVERIFIED | Confirm period and calculation steps |
| Annual tax | 3,044.20 | PwC sample link to fill | To fill | UNVERIFIED | Confirm bracket calculation and rounding |
| Monthly tax | 253.683 | PwC sample link to fill | To fill | UNVERIFIED | Confirm withholding and rounding |
| Monthly CSS | 7.990 | PwC sample link to fill | To fill | UNVERIFIED | Confirm CSS base and calculation |
| Monthly net | 1,544.726 | PwC sample link to fill | To fill | UNVERIFIED | Confirm intermediate precision and rounding against source |

**Known rounding variance (UNVERIFIED source):** PayLens will calculate net from the individually rounded payslip lines so those lines add up exactly. Using the supplied rounded lines gives 1,544.727. The supplied PwC net is 1,544.726; the project owner reports that it results from rounding only after calculation with unrounded amounts. The PwC explanation and all figures remain UNVERIFIED until the owner confirms the sources. Keep both values visible and test the agreed PayLens result separately from the source example.

## Technical plan - proposal only

### Versioned rules and scope

- Store every rule as versioned data, loaded from configuration or a database, with an effective start and end date, official source reference, legal provision, applicability, and verification status. Do not hard-code legal values in the engine.
- Select the applicable rule set using the payroll period and employee circumstances; reject missing, overlapping, or unverified rules rather than guessing. Keep versions for later changes, including a possible January 2027 change without assuming one will occur.
- Proposed initial scope: a standard private-sector employee under the general CNSS regime. Family deductions are optional inputs, subject to verified eligibility and interaction rules. Document exclusions and reject unsupported situations explicitly.

### Money and migration

- Use `BigDecimal` throughout and represent TND amounts to three decimal places. Use one shared rounding helper with an explicit rounding mode and a specified stage for each computed amount.
- Design decision: calculate each displayed payslip line using full-precision intermediate values, round each completed line to three decimals using a single helper, then calculate net from those rounded lines so the payslip reconciles exactly. For the supplied example, the expected PayLens net is 1,544.727, while the supplied PwC net is 1,544.726. The rounding mode and any legally required exceptions remain UNVERIFIED and must be confirmed from official sources.
- Design a Flyway migration for all monetary columns after reviewing the full schema and persistence mappings. Existing payslip amounts currently include two-decimal numeric columns; convert existing fictional demo data exactly by adding a third decimal place without changing its value. Identify historical demo data as fictional, test the migration on a copy, and agree backup and rollback steps before execution.

### Traceability and display

- Keep the existing traceable result structure and extend each calculation line with the selected rule version, effective date, source reference, inputs, calculation, and result. Display employer CNSS separately from the employee payslip and do not subtract it from employee net pay.
- Once the sources are verified and the design is approved, replace or clearly separate the landing constants for the fictional scenario from any verified Tunisian scenario. Update UI amount formatting and all relevant tests to three decimals, and derive the ladder from the applicable verified rules instead of hard-coded brackets.
- Update the README to distinguish verified supported rules, effective dates, and limitations. Keep the label **"Illustrative rules, not Tunisian tax law."** for the fictional example; remove or revise it only after the values and their applicability are verified and the displayed example actually uses them.

### Tests and approval gate

- Make the supplied PwC example the first acceptance test only after the source, the 9.68% employee CNSS rate, all applicable inputs, and the source values are verified. Expect the agreed PayLens net of 1,544.727 while documenting the supplied PwC net of 1,544.726 as a rounding variance.
- Add boundary tests at every verified IRPP bracket limit, the professional-expense deduction cap, and the 5,000 CSS threshold. Add tests for rounding stages and modes, effective-date selection and missing versions, family eligibility, separate employer contributions, and migration of historical fictional data.
- The owner must confirm the official sources and approve this plan before any engine implementation. No legal rates are approved by this document.

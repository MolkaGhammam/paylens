# API notes

All endpoints except `POST /auth/login` require `Authorization: Bearer <JWT>`. API data in these examples is fictional; the placeholder is not a token. The server returns a structured error with `code` and `message` for handled errors.

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/auth/login` | Public; accepts `email` and `password`, returns `token`, `tokenType` and `expiresAt`. Invalid credentials receive a generic 401. |
| GET | `/auth/me` | Authenticated; returns the current user's ID, display name, first and last name, optional phone, preferred language, email and role; it never returns the password hash. |
| PATCH | `/auth/me` | Authenticated; updates only first name, last name, optional phone and preferred language. Email and role are read-only. Shared demo accounts receive 403 here and on password change. |
| POST | `/auth/logout` | Authenticated; revokes all existing sessions for the current account. On a shared fictional demo account it ends only the caller's session in the browser, so other visitors stay signed in. |
| POST | `/auth/change-password` | Authenticated; requires the current password, new password and confirmation, and revokes existing sessions after a successful change. |
| GET | `/employees` | HR only; search by stored name or email and page through DTOs. |
| GET | `/admin/accounts` | Administrators only; search accounts and see each role, with counts per role. Returns no salary data. |
| GET | `/payslips/me` | Authenticated; returns the current user's payslips, newest pay month first. |
| GET | `/payslips/{id}` | Owner or HR. A non-HR user receives the same 404 for a missing or another employee's payslip. |
| GET | `/payslips/{id}/explanation` | Same access rule as the payslip; returns the stored lines formatted as a single newline-separated string. |
| POST | `/payroll-runs` | HR only; accepts a `period` (`YYYY-MM`, at most one month ahead) and an `entries` array of objects with `employeeId` and a `grossSalary` above 0. An employee may appear once per run and be paid once per month: a second payslip for the same month returns 409. Creation is transactional. |
| POST | `/payroll-runs/preview` | HR only; accepts `grossSalary` and returns the calculated contribution, tax and net pay without saving anything. |
| GET | `/payroll-runs` | HR only; accepts `page` and `size`, defaults to 20 items, caps size at 100, and orders by `createdAt` descending then ID descending. |

Payslip line labels and explanations follow the `Accept-Language` header (`en`, `fr` or `ar`; anything else falls back to English, never to the server's own locale). The interface always sends the reader's current language. `preferredLanguage` in `/auth/me` accepts `en`, `fr` and `ar`.

Each payslip line contains `ruleId`, `label`, `amount`, `inputs`, `kind` (`GROSS`, `CONTRIBUTION`, `TAX`, `NET` or `OTHER`) and `explanation`, a plain-language sentence the server writes from the stored inputs (`null` for a rule PayLens no longer recognises). The employee view renders these directly and does not call the explanation endpoint.

The list response contains `runs`, `page`, `pageSize`, `totalRuns` and `totalPages`. Each run has `id`, `createdAt`, `period`, `payslipCount`, `totalGross` and `totalNet`. Payslips include their `period`. The frontend creation form sends one employee entry, although the backend accepts multiple entries.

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

The example shows one line; a real response includes each persisted line, separated by newline characters. A missing token returns 401; an authenticated user without a required role receives 403. Validation failures return 400. Payslip access restrictions deliberately avoid confirming whether another employee's payslip exists.

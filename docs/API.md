# API notes

All endpoints except `POST /auth/login` require `Authorization: Bearer <JWT>`. API data in these examples is fictional; the placeholder is not a token. The server returns a structured error with `code` and `message` for handled errors.

| Method | Path | Access and behavior |
| --- | --- | --- |
| POST | `/auth/login` | Public; accepts `email` and `password`, returns `token`, `tokenType` and `expiresAt`. Invalid credentials receive a generic 401. |
| GET | `/auth/me` | Authenticated; returns the current user's ID, display name, first and last name, optional phone, preferred language, email and role; it never returns the password hash. |
| PATCH | `/auth/me` | Authenticated; updates only first name, last name, optional phone and preferred language. Email and role are read-only. |
| POST | `/auth/logout` | Authenticated; revokes all existing sessions for the current account. |
| POST | `/auth/change-password` | Authenticated; requires the current password, new password and confirmation, and revokes existing sessions after a successful change. |
| GET | `/employees` | HR only; search by stored name or email and page through DTOs. |
| GET | `/payslips/me` | Authenticated; returns the current user's payslips. |
| GET | `/payslips/{id}` | Owner or HR. A non-HR user receives the same 404 for a missing or another employee's payslip. |
| GET | `/payslips/{id}/explanation` | Same access rule as the payslip; returns the stored lines formatted as a single newline-separated string. |
| POST | `/payroll-runs` | HR only; accepts an `entries` array of objects with `employeeId` and `grossSalary`, and returns the created run. Creation is transactional. |
| GET | `/payroll-runs` | HR only; accepts `page` and `size`, defaults to 20 items, caps size at 100, and orders by `createdAt` descending then ID descending. |

Each payslip line contains `ruleId`, `label`, `amount`, `inputs`, `kind` (`GROSS`, `CONTRIBUTION`, `TAX`, `NET` or `OTHER`) and `explanation`, a plain-language sentence the server writes from the stored inputs (`null` for a rule PayLens no longer recognises). The employee view renders these directly and does not call the explanation endpoint.

The list response contains `runs`, `page`, `pageSize`, `totalRuns` and `totalPages`. The frontend creation form sends one employee entry, although the backend accepts multiple entries.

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

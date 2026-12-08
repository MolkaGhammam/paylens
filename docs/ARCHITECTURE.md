# Architecture notes

PayLens is a single Spring Boot application with a separate React frontend. The browser calls the REST API; Spring Security authenticates bearer tokens before protected operations. Controllers translate HTTP requests to services. Services coordinate authorization, the payroll engine and persistence; Spring Data JPA repositories store entities in PostgreSQL. Flyway owns the schema migration and Hibernate validates it at startup.

## Calculation and explanation

`PayrollRulesEngine` accepts a gross salary and an immutable rule configuration. It applies a contribution and progressive tax brackets, rounding monetary amounts to two decimal places with `HALF_UP`. The engine returns totals and ordered rule lines containing identifiers, amounts and inputs. `PayrollRunService` persists the run, payslip and lines in a transaction. `PayslipExplanationService` formats the persisted lines; it does not call an AI model or recalculate them.

`PayrollRule` is the single source for rule IDs, the labels stored with new lines, each line's kind and its plain-language explanation. Explanations are written at read time from the inputs stored with each line, so they describe the calculation that was persisted; clients group lines by kind and need no knowledge of rule IDs.

## Boundaries and trade-offs

- Role authorization for payroll creation and listing is enforced in the service; payslip reads check the current user's identity and role.
- API responses use DTOs rather than JPA entities. Open-session-in-view is disabled.
- The frontend decodes a token role only for presentation; the server is the authorization boundary. Tokens are held in React state, so reload signs the user out.
- An HS256 shared secret simplifies this demonstration but requires careful key distribution and rotation. Logout and password changes increment a server-side session version, invalidating existing tokens for that account. Refresh tokens are not implemented.
- Stored explanation inputs support traceability, but historical rule versioning, audit logging and production deployment controls are not implemented.
- The development seeder is explicitly enabled and restricted to the `dev` profile. It must never be enabled in production.

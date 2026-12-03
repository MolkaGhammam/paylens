# PayLens

## Backend

From the `backend` directory, run `./mvnw clean test` (macOS/Linux) or
`.\mvnw.cmd clean test` (Windows). Java 17 is required; the wrapper downloads Maven.

To enable fictional demo data, run the backend with the `dev` Spring profile and
set `PAYLENS_DEMO_SEED_ENABLED=true`, `PAYLENS_DEMO_SEED_EMPLOYEE_PASSWORD`,
`PAYLENS_DEMO_SEED_HR_PASSWORD`, and `PAYLENS_DEMO_SEED_ADMIN_PASSWORD` in your
environment, alongside `PAYLENS_JWT_SECRET` and database configuration. Supply your
own demo passwords; none are provided in source. Demo accounts are
`demo.employee@example.com`, `demo.hr@example.com`, and `demo.admin@example.com`.
Never enable the dev profile in production.

## Frontend

The React and TypeScript frontend is in `frontend`. From that directory, run
`npm install` and `npm run dev` to start the Vite development server. See the
[frontend README](frontend/README.md) for frontend-specific notes.

## Local Git hooks

With Gitleaks on your PATH, install this repository's local hooks from the root:

```sh
git config core.hooksPath scripts/hooks
```

The pre-commit hook scans staged changes and the pre-push hook scans all local
Git refs. These checks require Gitleaks and run only in checkouts where the hook
path is configured. A Gitleaks check in GitHub Actions is planned separately.

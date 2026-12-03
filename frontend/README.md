# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Backend tests and demo data

From the `backend` directory, run `./mvnw clean test` (macOS/Linux) or
`.\mvnw.cmd clean test` (Windows). Java 17 is required; the wrapper downloads Maven.

To enable fictional demo data, run the backend with the `dev` Spring profile and
set `PAYLENS_DEMO_SEED_ENABLED=true`, `PAYLENS_DEMO_SEED_EMPLOYEE_PASSWORD`,
`PAYLENS_DEMO_SEED_HR_PASSWORD`, and `PAYLENS_DEMO_SEED_ADMIN_PASSWORD` in your
environment, alongside `PAYLENS_JWT_SECRET` and database configuration. Supply your
own demo passwords; none are provided in source. Demo accounts are
`demo.employee@example.com`, `demo.hr@example.com`, and `demo.admin@example.com`.
Never enable the dev profile in production.

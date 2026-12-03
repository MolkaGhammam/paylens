# Frontend

From this directory, run `npm install`, `npm run dev`, or `npm test`.
Set `VITE_API_BASE_URL` in your local environment; `.env.example` shows the
local development proxy path without secrets.

The Vite development server proxies `/api` to `http://localhost:8080` and
removes the `/api` prefix. This proxy works only with the Vite dev server.
Production will serve the frontend and backend from the same origin; Docker
configuration for that will be handled separately.

# Lokalens React

The React, TypeScript, and Tailwind Lokalens frontend uses the FastAPI service in `../backend/`. SQLite stores catalog, account, favorite, and listing data. Gemini and Groq credentials belong in the backend’s ignored `.env`.

## Run

Start the [backend](../backend/README.md) on port 8000. Then, from this directory on Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

Vite forwards `/api/v1` to `http://127.0.0.1:8000` in development and preview. Set `LOKALENS_API_PROXY_TARGET` before starting Vite to change the target. The app opens to guest Chat. Create shopper accounts in Profile. For `/admin`, start the backend with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set for the initial admin.

Set `ENABLE_DEMO_ADMIN=true` in the backend’s `.env` for the localhost **Use demo account** button on `/admin`.

For deployment, route `/api/v1` to FastAPI and serve `index.html` for app routes such as `/admin`. If the API has a separate origin, set `VITE_API_ORIGIN` to that origin when building React and add the frontend origin to the backend’s `CORS_ORIGINS`.

## Verify

```sh
npm run build
npx playwright install chromium
npm test
```

The browser suite launches FastAPI on port 4871 with a temporary seeded SQLite database and runs Vite on port 4173. It uses the backend virtual environment if present. Set `LOKALENS_PYTHON` to use another Python interpreter with the backend dependencies installed, or `LOKALENS_BROWSER=msedge` to use installed Microsoft Edge. The suite uses keyword search and template replies, so provider credentials and the development database stay out of the tests.

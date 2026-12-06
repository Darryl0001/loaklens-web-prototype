# Lokalens React

This is the React, TypeScript, and Tailwind CSS port of the Lokalens Flutter prototype in the parent directory. It uses the original font and artwork from `../assets` and the same in-memory demo catalog. Keep this directory alongside the Flutter project when installing or building. The production build bundles the assets it uses.

## Run

From this directory, with Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The app opens to guest Chat. Use `/admin` for the direct admin entry and configure a production host to serve `index.html` for that route. The parent README lists the demo accounts and workflows.

## Verify

```sh
npm run build
npx playwright install chromium
npm test
```

Set `LOKALENS_BROWSER=msedge` to run the browser tests against installed Microsoft Edge. Mock changes last for the current page session.

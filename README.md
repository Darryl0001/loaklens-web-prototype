# Lokalens React

This is the React, TypeScript, and Tailwind CSS port of the Lokalens Flutter prototype. It uses the same in-memory demo catalog. The images, Inter font, and favicon are bundled from `assets/`. The icons and font licenses are in `public/fonts/`. The React project can build independently of the Flutter project.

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

# Doki frontend

Standalone React and Vite frontend for the documents platform.

## Run locally

1. Start the backend from the repository root with `npm start`.
2. In this directory, run `npm install` once, then `npm run dev`.
3. Open the local URL printed by Vite.

Vite forwards `/api` requests to `http://localhost:3000`. The app sends the
`X-User-Id` header on every API request; the active ID can be changed in the
top bar and is saved in this browser.

Run `npm run build` to create the production bundle in `dist/`.

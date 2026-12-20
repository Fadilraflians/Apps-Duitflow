# Duitflow

React/Vite client and Express API backed by PostgreSQL. The API creates the
`users`, `user_wallets`, `transactions`, and `goals` tables at startup when they
do not exist.

## Neon PostgreSQL

Production uses the Neon database `duitflow-db`, created through the Vercel
Marketplace. The integration sets `DATABASE_URL` in Vercel automatically, and
the `/api` function creates the tables on first use.

For local development, copy `.env.example` to `.env` and paste the Neon
connection string (Vercel > Storage > duitflow-db). Keep `.env` out of Git.

To copy all data from another PostgreSQL database into an empty one, set
`SOURCE_DATABASE_URL` and `TARGET_DATABASE_URL`, then run
`npm run migrate:postgres`. The source is only read, and the script stops if
the target already has data.

`npm run migrate:legacy` imports the old MySQL `database_dump.sql` instead.

## Installing on a phone

The site is a PWA: on Android use Chrome's "Install app", on iPhone use Safari's
"Add to Home Screen". `public/sw.js` caches the app shell only, never API data.

## Development

Run `npm install`, then `npm run dev` for the frontend. Start the API with
`node backend/server.js` in another terminal. Set `VITE_API_URL` if the API is
not available at `http://<host>:5000/api`.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

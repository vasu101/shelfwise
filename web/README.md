# Shelfwise web

This directory contains the React and Vite frontend scaffold for Shelfwise. The approved product and UI behavior is specified in [`../docs/01_PRODUCT_BRIEF.md`](../docs/01_PRODUCT_BRIEF.md) and [`../docs/03_UI_UX_SPECIFICATION.md`](../docs/03_UI_UX_SPECIFICATION.md). The current frontend is still the starter screen; feature implementation has not begun.

## Local development

Install dependencies and start the Vite server:

```sh
npm ci
npm run dev
```

The dev server proxies `/api` requests to `http://localhost:8080` by default. Set `VITE_DEV_API_TARGET` to use a different local backend URL.

## Checks

```sh
npm run build
npm run lint
```

The build runs TypeScript project checks before producing `dist/`. Playwright configuration and end-to-end specs will be added with the first implemented user flows.

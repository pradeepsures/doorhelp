# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Vendor location map

The vendor detail map uses the stored coordinates and reverse-geocodes them with a Nominatim-compatible endpoint. Configure providers with:

- `VITE_OSM_TILE_URL` — map tile URL template; defaults to OpenStreetMap's public tile server.
- `VITE_NOMINATIM_URL` — reverse-geocoding endpoint; defaults to the public Nominatim reverse endpoint.

The browser caches address results for 30 days and rate-limits requests to at least 1.1 seconds apart across same-origin tabs where Web Locks are available. Public Nominatim is intended for development/testing; use a shared, cached proxy or a self-hosted/commercial provider for production or multi-user traffic. A replacement geocoder should return Nominatim-compatible `display_name` and `address` fields, or its response adapter should be updated in `src/Services/reverseGeocodeService.js`.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

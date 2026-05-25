# IskolarLink React Frontend

SPA connected to the Laravel API in the parent directory.

## Scripts

- `npm run dev` — development server (port 5173)
- `npm run build` — production build to `dist/`
- `npm run preview` — preview production build

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | Laravel API base URL |

## Notes

- All PHP `.php` API paths were removed; requests use Laravel REST routes in `src/lib/api.ts`.
- Sanctum bearer tokens are stored in `localStorage` under `iskolarlink_api_token`.
- UI, routes, and pages match the original `IskolarLink - REACT` project.

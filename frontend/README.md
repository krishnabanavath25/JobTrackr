# JobTrackr — front end

React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + TanStack Query + React Router 7.

Talks to the ASP.NET Core API in `../backend` (default `http://localhost:5229`).

## Run

```powershell
npm install
npm run dev        # http://localhost:5173
```

Sign in with the seeded admin: **admin@jobtrackr.com / Admin@12345** (see `../README.md`).

The dev server proxies `/api` → `http://localhost:5229` (`vite.config.ts`), so there is no CORS
round-trip. Override with `VITE_API_BASE_URL` in `.env.local` (see `.env.example`) if the API
runs elsewhere.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server, HMR, port 5173 (strict) |
| `npm run build` | `tsc -b` type-check, then production bundle in `dist/` |
| `npm run preview` | serve `dist/` locally |
| `npm run lint` | oxlint — currently 0 warnings, 0 errors |

## Structure

```
src/
├─ api/            authApi.ts, applicationsApi.ts, adminApi.ts — one function per endpoint
├─ auth/           AuthProvider (state + actions), authContext (useAuth), ProtectedRoute guards
├─ components/
│  ├─ AppLayout.tsx    sidebar + mobile drawer + outlet
│  ├─ PageHeader.tsx
│  └─ ui/              Button, Field/Input/Select/Textarea, Badge, Card,
│                      Feedback (spinners, skeletons, empty/error), Modal, Pagination, Toast
├─ lib/
│  ├─ api.ts           axios instance, bearer token, single-flight refresh, error messages
│  ├─ tokenStore.ts    localStorage session + subscribers
│  ├─ queryKeys.ts     every cache key in one place
│  ├─ queryClient.ts   TanStack Query defaults
│  ├─ format.ts        dates, INR salary ranges, initials, relative time
│  └─ cn.ts            className joiner
├─ pages/          Login, Register, Dashboard, Applications, ApplicationDetail,
│                  ApplicationForm, AdminUsers, NotFound
└─ types/api.ts    types that mirror the backend DTOs
```

## How the pieces fit

**Sessions.** `POST /auth/login` returns access + refresh tokens; both are kept in
`localStorage` so a refresh or a new tab stays signed in. The axios request interceptor adds
`Authorization: Bearer …`. When any request comes back `401`, the response interceptor runs
*one* refresh (all concurrent 401s await the same promise), stores the rotated tokens, and
replays the original requests. If the refresh fails, the session is cleared and the router
redirects to `/login?redirect=<previous path>`.

**Server state.** TanStack Query owns everything fetched. Mutations invalidate
`queryKeys.applicationList`, `queryKeys.application(id)` and `queryKeys.dashboard`, so the list,
detail and dashboard counts stay consistent without manual refetching.

**URL as state.** The applications list keeps `status`, `search` and `page` in the query string,
so a filtered view survives reload, the back button and sharing. The search box is debounced
350 ms; filter chips and pagination write straight to the URL.

**Forms.** React Hook Form + Zod (`ApplicationFormPage`, `LoginPage`, `RegisterPage`). The Zod
schemas mirror the API's `DataAnnotations` rules (required fields, max lengths, URL shape,
`salaryMax >= salaryMin`), so most mistakes are caught before a round-trip.

**Accessibility.** Native `label`/`htmlFor` pairs on every field, `aria-invalid` on failed
inputs, `role="alert"` on form errors, `aria-live` toast region, visible focus rings, keyboard
dismissable dialog, and 44 px-ish touch targets on mobile.

## Conventions

- Types flow from `types/api.ts`; when a backend DTO changes, change it there first and let
  `tsc` point at the fallout.
- Data fetching lives in `api/*`, never inline in components.
- Feature states are explicit: loading (skeleton/spinner), empty (EmptyState with a CTA),
  error (ErrorState with retry).
- Currency is INR with compact suffixes (`₹12L – ₹18L`); dates use `en-IN`.

## Not done yet

- No unit/component tests (the routes were verified with a scripted Chrome E2E pass).
- Single ~547 kB bundle — route-level `React.lazy` would split it.
- No dark mode, no i18n.

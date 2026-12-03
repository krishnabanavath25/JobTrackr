# JobTrackr

A job-application tracker: **ASP.NET Core 9** (clean architecture) API + **React 19 / TypeScript** front end.

Track every role from *Wishlist* → *Applied* → *Interview* → *Offer* / *Rejected*, with a full status
history per application, JWT auth with refresh-token rotation, and an admin-only user list.

---

## 1. What is in the repo

```
JobTrackr/
├─ backend/
│  ├─ JobTrackr.Domain/          entities, enums, BaseEntity
│  ├─ JobTrackr.Application/     DTOs, interfaces, settings, PagedResult
│  ├─ JobTrackr.Infrastructure/  EF Core DbContext, services, Identity, migrations
│  ├─ JobTrackr.Api/             controllers, middleware, Program.cs
│  └─ JobTrackr.sln
├─ frontend/                     React 19 + TS + Vite + Tailwind 4
└─ .github/workflows/            (empty — CI not set up yet)
```

## 2. Prerequisites

| Tool | Version used | Check |
|---|---|---|
| .NET SDK | 9.0 | `dotnet --version` |
| SQL Server | any edition / LocalDB | `Get-Service MSSQLSERVER` |
| Node.js | 20+ (24 used here) | `node --version` |
| npm | 10+ (11 used here) | `npm --version` |

## 3. Run the backend

```powershell
cd backend
dotnet restore
dotnet build
cd JobTrackr.Api
dotnet run --launch-profile http
```

- API: <http://localhost:5229>
- Swagger UI: <http://localhost:5229/swagger>
- Health check: `Invoke-WebRequest http://localhost:5229/swagger/v1/swagger.json`

**Secrets are already configured** for this machine in the `JobTrackr.Api` user-secrets
(`dotnet user-secrets list --project backend/JobTrackr.Api`):

| Key | Value |
|---|---|
| `Jwt:Key` | `change-this-to-a-long-random-string-of-32-plus-characters` |
| `SeedAdmin:Email` | `admin@jobtrackr.com` |
| `SeedAdmin:Password` | `Admin@12345` |

On first run `IdentitySeeder` creates the `Admin` and `User` roles plus that admin account.
The connection string in `appsettings.json` points at `Server=DESKTOP-G4105US;Database=JobTrackrDb`
(Windows auth). Change it if your SQL instance is named differently.

> The seeded admin password and JWT key are development values — replace them before deploying.

### Apply migrations / reset the database

```powershell
cd backend
dotnet ef database update --project JobTrackr.Infrastructure --startup-project JobTrackr.Api
# start over:
dotnet ef database drop -f --project JobTrackr.Infrastructure --startup-project JobTrackr.Api
```

## 4. Run the front end

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173> and sign in with the seeded admin above.

`vite.config.ts` proxies `/api` → `http://localhost:5229`, so the browser stays on one origin and
CORS never comes into play in development. To call the API directly instead, copy `.env.example`
to `.env.local` and set `VITE_API_BASE_URL=http://localhost:5229/api` (the API already allows
`http://localhost:5173` in `Cors:Origins`).

### Front-end scripts

| Command | Does |
|---|---|
| `npm run dev` | Vite dev server with HMR on :5173 |
| `npm run build` | `tsc -b` type-check + production bundle into `dist/` |
| `npm run preview` | serve the built bundle |
| `npm run lint` | oxlint (0 warnings, 0 errors) |

## 5. API reference

Base URL `http://localhost:5229/api`. All `/applications` and `/admin` routes need
`Authorization: Bearer <accessToken>`.

### Auth

| Method | Route | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{ fullName, email, password }` | returns `AuthResponse` |
| POST | `/auth/login` | `{ email, password }` | `401` + `{ errors }` on bad credentials |
| POST | `/auth/refresh` | `{ refreshToken }` | rotates the refresh token |
| POST | `/auth/logout` | `{ refreshToken }` | auth required, `204` |
| GET | `/auth/me` | — | `{ id, email, name, roles }` |

`AuthResponse`: `{ accessToken, refreshToken, expiresAt, email, fullName, roles[] }`
(access token 15 min, refresh token 7 days).

### Applications

| Method | Route | Notes |
|---|---|---|
| GET | `/applications?status=&search=&page=1&pageSize=20` | `PagedResult<ApplicationListItemDto>` |
| GET | `/applications/{id}` | `ApplicationDetailDto` incl. `history[]` |
| POST | `/applications` | `CreateApplicationRequest` → `201` |
| PUT | `/applications/{id}` | `UpdateApplicationRequest` (status is *not* changed here) |
| PATCH | `/applications/{id}/status` | `{ status }` → appends status history |
| DELETE | `/applications/{id}` | `204` |

`pageSize` is clamped to 1–100 server-side; results are ordered by `createdAt` desc and scoped
to the calling user.

### Admin

| Method | Route | Notes |
|---|---|---|
| GET | `/admin/users` | `Admin` role only → `[{ id, email, fullName, createdAt }]` |

### Enums (serialised as strings)

`ApplicationStatus`: `Wishlist | Applied | Interview | Offer | Rejected`
`WorkMode`: `Onsite | Hybrid | Remote`

## 6. Front-end architecture

```
frontend/src/
├─ api/            one module per controller (authApi, applicationsApi, adminApi)
├─ auth/           AuthProvider, authContext (useAuth), route guards
├─ components/     AppLayout, PageHeader, ui/* (Button, Field, Badge, Modal, Toast, Pagination…)
├─ lib/            axios client, token store, formatters, query keys, query client
├─ pages/          Login, Register, Dashboard, Applications, Detail, Form, AdminUsers, NotFound
└─ types/api.ts    mirrors the backend DTOs
```

**Auth flow** — `POST /auth/login` → `AuthResponse` stored in `localStorage`
(`lib/tokenStore.ts`) → the axios request interceptor attaches the bearer token → on a `401`
the response interceptor performs a **single-flight refresh** (one `/auth/refresh` call shared by
all queued requests) and retries them; if refresh fails it clears the session and redirects to
`/login?redirect=<where you were>`. Access tokens live 15 minutes, so this path runs routinely.

**Server state** — TanStack Query. Query keys come from `lib/queryKeys.ts`; mutations invalidate
the list, the detail, and the dashboard so the UI never shows stale counts.

**URL as state** — list filters (`?status=Applied&search=nimbus&page=2`) live in the URL, so a
filtered view survives refresh, the back button and link sharing. Typing is debounced 350 ms.

## 7. Known gaps / next steps

- `GET /applications` has no stats endpoint; the dashboard gets counts from five 1-row pages and
  reads `totalCount`. Add `GET /applications/stats` when the list gets big.
- `Resume`, `Interview`, `Contact` and `MatchResult` entities exist in the domain but have no
  endpoints or UI yet.
- No test projects on the backend, no unit tests on the front end (the app was verified with a
  scripted Chrome E2E pass over every route).
- The production build is a single ~547 kB JS chunk; route-level `React.lazy` would split it.
- `.github/workflows/` is empty — add CI for `dotnet build`, `dotnet test`, `npm ci && npm run build`.

## 8. Commit

```powershell
cd D:\JobTrackr
git add -A
git commit -m "Add React front end and fix UTC timestamp serialisation"
```

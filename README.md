# FootpathScore — Bengaluru Civic Walkability Platform (Frontend)

FootpathScore is a mobile-first React 18 civic web application for Bengaluru where citizens report broken or blocked footpaths, every BBMP ward receives a transparent walkability score (0–100), and Ward Engineers close issues with photo proof ("after" photos) verified by citizens.

The app ships with a complete stateful mock API layer (`VITE_USE_MOCK=true`) covering 25 BBMP wards and 82 realistic issues, and can switch to an Express/MongoDB backend by toggling one environment variable.

---

## Tech Stack

- **React 18 + Vite** (JavaScript)
- **React Router v6** (nested role-based routes, lazy loading with `React.lazy` & `Suspense`)
- **Tailwind CSS** (mobile-first, accessible green & slate design system)
- **Axios** (single configured instance with in-memory Bearer token and silent `/auth/refresh` interceptor)
- **TanStack Query (React Query)**
- **react-hook-form + zod**
- **react-leaflet + OpenStreetMap**, `leaflet.markercluster`, `leaflet.heat`
- **Recharts** for ward & city analytics charts
- **exifr** (EXIF GPS extraction) & **browser-image-compression**
- **react-hot-toast** & **lucide-react**

---

## Setup Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_USE_MOCK=true
   ```
   - Set `VITE_USE_MOCK=true` to run completely standalone with mock Bengaluru data.
   - Set `VITE_USE_MOCK=false` and point `VITE_API_URL` to your Express/MongoDB API server.

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm run preview
   ```

---

## Demo Credentials

On `/login`, you can also use the **1-Click Sign In** buttons.

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Citizen** | `citizen@footpath.in` | `Citizen@123` | `/citizen` |
| **Official (Ward Engineer)** | `official@footpath.in` | `Official@123` | `/official` |
| **Admin (BBMP)** | `admin@footpath.in` | `Admin@123` | `/admin` |

---

## Folder Structure

```text
src/
├── api/            # Axios client (interceptors + refresh flow) & REST service modules
├── components/     # Domain widgets (ScoreGauge, BeforeAfterSlider, MapPicker, FileDropzone, etc.)
│   └── ui/         # Reusable primitives (Button, Input, Select, Modal, Card, Table, Tabs, Pagination)
├── context/        # AuthContext (in-memory token) & LanguageContext (EN/KN toggle)
├── hooks/          # Custom hooks (useDebounce)
├── layouts/        # PublicLayout & DashboardLayout (role-filtered sidebar + mobile bottom nav)
├── mocks/          # 25 BBMP wards, 82 issues, demo users, stateful mock DB
├── pages/
│   ├── public/     # Landing, Leaderboard, WardDetail, IssueMap, IssueDetail, Auth, About
│   ├── citizen/    # Dashboard, 4-step ReportIssue wizard, MyReports, Profile
│   ├── official/   # Dashboard, AssignedIssues (queue + route map), ResolveIssue
│   └── admin/      # Analytics, ManageWards, ManageUsers, AdminIssues, AuditLog
├── routes/         # AppRouter & ProtectedRoute
└── utils/          # Geo helpers, SLA calculator, score formula, CSV export, i18n dictionary
```

---

## Walkability Score Formula

Each ward's score (0–100) combines four weighted metrics:

- **40%** Resolution Speed
- **25%** Open Issue Density per km of road
- **20%** SLA Compliance (High: 24h, Medium: 72h, Low: 120h)
- **15%** Citizen-Confirmed Fixes

Color tiers: **Red** `< 40` (Critical), **Amber** `40–70` (Needs Attention), **Green** `> 70` (Walkable).

---

## API Contract

When `VITE_USE_MOCK=false`, the frontend expects the following REST endpoints with `withCredentials: true` (httpOnly refresh cookie) and JSON/multipart payloads:

### Authentication
- `POST /auth/register` — `{ name, email, password, wardId }` -> `{ accessToken, user }`
- `POST /auth/login` — `{ email, password }` -> `{ accessToken, user }`
- `POST /auth/refresh` — uses httpOnly refresh cookie -> `{ accessToken, user }`
- `POST /auth/logout` — clears refresh cookie
- `GET /auth/me` — returns `{ user }`
- `PATCH /auth/me` — `{ name?, wardId?, currentPassword?, newPassword? }` -> `{ user }`

### Issues
- `GET /issues` — Query params: `status`, `category`, `ward`, `severity`, `slaState`, `dateFrom`, `dateTo`, `search`, `reportedBy`, `assignedTo`, `near=lat,lng`, `radius`, `sort`, `page`, `limit` -> `{ items, total, page, limit, totalPages }`
- `POST /issues` — `multipart/form-data` (`photo` + `category`, `severity`, `description`, `wardId`, `address`, `lat`, `lng`, `affects`) -> `{ issue, slaHours }`
- `GET /issues/:id` — returns full issue object including `comments` and `auditLogs`
- `PATCH /issues/:id/status` — `multipart/form-data` or JSON (`status`, `afterPhoto?`, `workNotes?`, `rejectionReason?`, `assignedTo?`) -> updated issue
- `POST /issues/:id/upvote` — toggles upvote -> `{ upvotes, hasUpvoted }`
- `POST /issues/:id/confirm` — `{ action: 'confirm' | 'reopen', comment }` -> updated issue
- `POST /issues/:id/comments` — `{ text }` -> created comment

### Wards & Leaderboard
- `GET /wards` — returns array of wards with computed metrics
- `POST /wards` — `{ wardNumber, name, centerLat, centerLng, assignedOfficialId }`
- `PATCH /wards/:id` — updates ward metadata / official assignment
- `GET /wards/:id` — returns `{ ward, issues }`
- `GET /leaderboard` — returns ranked wards array

### Analytics & Admin
- `GET /analytics/summary` — returns `{ totalReports, fixedThisMonth, avgFixHours, cityScore, slaCompliancePct, openIssues, slaBreachedCount, byCategory, issuesOverTime, resolutionHistogram, wardComparison }`
- `GET /admin/users` — Query params: `role`, `search` -> array of users
- `POST /admin/users` — `{ name, email, password, wardId, role: 'official' }` -> created user
- `PATCH /admin/users/:id` — `{ role?, active?, wardId? }` -> updated user
- `GET /admin/audit-logs` — Query params: `status`, `search` -> array of audit log events

---

## Deployment (Vercel / Netlify)

SPA fallback rewrites are already included:
- **Vercel:** [`vercel.json`](./vercel.json) rewrites all routes to `/index.html`.
- **Netlify:** [`public/_redirects`](./public/_redirects) includes `/* /index.html 200`.

### Steps to Deploy
1. Push the repository to GitHub.
2. Import the project in **Vercel** or **Netlify**.
3. Set Build Command to `npm run build` and Output Directory to `dist`.
4. Add environment variables `VITE_USE_MOCK=true` (or `false` + `VITE_API_URL` for production API).
5. Deploy!

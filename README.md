# Atria FacilityCare — Campus Maintenance Requisition & Workflow System

Full-stack institutional maintenance requisition and approval platform for **Atria Institute of Technology, Anandanagar, Bengaluru**, organized with separated `frontend/` (React + Vite) and `backend/` (Express REST API) directories.

---

## Project Architecture

```text
├── frontend/                  # React 19 + Vite client application
│   ├── index.html
│   ├── public/assets/aistudio/
│   └── src/
│       ├── components/        # AuthPage, Sidebar, Navbar, Modals, AtriaFormSlip, ProfileSettings
│       ├── dashboards/        # Staff, HOD, Principal, FacilitySupervisor, Admin dashboards
│       ├── data/              # Institutional departments, categories, priority levels, roles
│       ├── services/          # API client (in-memory Bearer token + httpOnly cookie session)
│       ├── styles/            # Tailwind CSS + motion/reduced-motion & print stylesheet
│       ├── App.jsx
│       └── main.jsx
├── backend/                   # Express REST API & role-based access control
│   ├── app.js                 # Express router, security headers, API error handlers
│   ├── controllers/           # authController, adminController, ticketController, analyticsController
│   ├── middleware/            # HMAC-SHA256 session tokens, requireAuth, requireRoles, authRateLimit
│   ├── routes/                # /api/auth, /api/admin, /api/tickets, /api/analytics
│   ├── store/                 # Atomic JSON store + scrypt password hashing (backend/data/store.json)
│   └── data/                  # Persistent runtime store directory
├── server.ts                  # Unified Express + Vite dev/production HTTP server (Port 3000)
├── vite.config.ts             # Vite build configuration targeting frontend/ -> dist/
├── tsconfig.json
├── .env.example
└── package.json
```

---

## Role Workflow & Access Control

1. **Staff Registration & Sign In**
   - Users register with their **Employee ID**, **Full Name**, **Department**, **Mobile Number**, and **Password**.
   - Self-registration always assigns `STAFF`.
2. **2-Click Admin Portal**
   - Clicking the Atria Institute logo **twice** on the sign-in screen opens the **Admin Portal** (`POST /api/auth/admin-portal`).
   - The System Administrator can directly create **HOD**, **Principal**, **Facility Supervisor**, **Staff**, or **Admin** accounts with a role selector, reassign user roles, suspend/authorize accounts, reset passwords, delete accounts/tickets, and monitor all departments via interactive charts.
3. **Maintenance Requisition Pipeline**
   - **Staff** fills out a maintenance requisition, previews the **exact institutional slip (`AtriaFormSlip`)** before submission, and submits it to their department **HOD** (`Submitted to HOD`).
   - **Department HOD** monitors department cases and either **Approves** (routing to **Facility Supervisor** or **Principal**) or **Rejects** (reason optional).
   - **Principal** monitors all departments via charts, sanctions/declines requests forwarded by HODs, and can issue **Direct Facility Work Orders** (`Direct Request to Facility`).
   - **Facility Supervisor** transitions dispatched orders to **Work in Progress** and marks them **Resolved** upon completion.

---

## API Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/api/meta` | Public | Departments, categories, priorities, roles |
| `POST` | `/api/auth/register` | Public | Register a `STAFF` account |
| `POST` | `/api/auth/login` | Public | Authenticate with Employee ID & password |
| `POST` | `/api/auth/admin-portal` | Public | Open Admin Portal session |
| `POST` | `/api/auth/logout` | Authenticated | Clear session cookie |
| `GET` | `/api/auth/me` | Authenticated | Restore active user session |
| `PATCH` | `/api/auth/profile` | Authenticated | Update name, contact info, or password |
| `GET` | `/api/admin/users` | `ADMIN` | List registered accounts |
| `POST` | `/api/admin/users` | `ADMIN` | Create an account with an assigned role |
| `PATCH` | `/api/admin/users/:employeeId` | `ADMIN` | Update role, access status, or password |
| `DELETE` | `/api/admin/users/:employeeId` | `ADMIN` | Delete a user account |
| `GET` | `/api/tickets` | Authenticated | List role-scoped requisitions |
| `POST` | `/api/tickets` | `STAFF`, `PRINCIPAL`, `ADMIN` | Submit requisition or executive direct order |
| `PATCH` | `/api/tickets/:id/hod-decision` | `HOD`, `ADMIN` | Approve/route or reject department ticket |
| `PATCH` | `/api/tickets/:id/principal-decision` | `PRINCIPAL`, `ADMIN` | Sanction or decline escalated ticket |
| `PATCH` | `/api/tickets/:id/facility-status` | `FACILITY_SUPERVISOR`, `ADMIN` | Mark `Work in Progress` or `Resolved` |
| `DELETE` | `/api/tickets/:id` | `ADMIN` | Delete a requisition record |
| `GET` | `/api/analytics` | `PRINCIPAL`, `ADMIN` | Aggregated campus & department metrics |
| `GET` | `/api/settings` | Public | Fetch institutional branding, UI theme & lists |
| `PATCH` | `/api/settings` | `ADMIN` | Update project branding, UI theme, density, lists |
| `POST` | `/api/settings/reset` | `ADMIN` | Restore default project & UI settings |

---

## Environment Variables

Copy `.env.example` to `.env` if customizing deployment settings:

```env
PORT=3000
SESSION_SECRET=replace-with-a-random-32-byte-secret
NODE_ENV=development
```

When `SESSION_SECRET` is omitted locally, the backend generates a cryptographically random 32-byte key at startup.

---

## Local Development & Production Deployment

```bash
# Install dependencies
npm install

# Run unified development server (Express API + Vite middleware on port 3000)
npm run dev

# Build frontend production bundle into dist/
npm run build

# Typecheck across frontend, backend, and server entry
npm run lint

# Start production server serving dist/ + /api/* on port 3000
npm start
```

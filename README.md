# Atria FacilityCare — Campus Maintenance Requisition OS

Full-stack digital maintenance requisition, multi-role approval, accounts verification, preventive scheduling, campus contact directory, and analytics platform built for **Atria Institute of Technology (Hebbal, Anandanagar, Bengaluru – 560 024)**.

---

## Clean Folder Structure

Frontend and backend live in cleanly separated standalone directories (`frontend/` and `backend/`), backed by **MongoDB** (inspectable live in **MongoDB Compass**):

```text
├── backend/                          # Standalone Express + Mongoose API
│   ├── .env.example                  # Backend environment template (PORT, MONGODB_URI)
│   ├── package.json                  # Backend dependencies (express, mongoose, dotenv)
│   ├── server.js                     # Standalone API entry point (Port 5000)
│   ├── app.js                        # Express router & API middleware
│   ├── config/
│   │   └── database.js               # MongoDB connection & automatic JSON-to-Mongo migration
│   ├── models/                       # Mongoose schemas (MongoDB Compass collections)
│   │   ├── User.js                   # collection: users
│   │   ├── Ticket.js                 # collection: tickets
│   │   ├── PreventiveSchedule.js     # collection: preventive_schedules
│   │   ├── AuditLog.js               # collection: audit_logs
│   │   └── SystemConfig.js           # collection: system_configs
│   ├── middleware/
│   │   └── auth.js                   # Bearer token + HttpOnly cookie auth & RBAC guards
│   ├── store/
│   │   └── db.js                     # Unified MongoDB + fallback JSON datastore
│   ├── controllers/                  # Business logic per domain
│   └── routes/                       # REST route definitions
│
├── frontend/                         # Standalone React + Vite + Tailwind UI
│   ├── .env.example                  # Optional VITE_API_URL template
│   ├── package.json                  # Frontend dependencies (react, vite, lucide-react, jspdf, motion)
│   ├── vite.config.ts                # Vite config (Port 5173, proxies /api -> http://localhost:5000)
│   ├── tsconfig.json
│   ├── index.html
│   ├── public/assets/                # Atria campus photos & crest logos
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── services/api.js           # API client
│       ├── data/initialData.js       # Department, role & SLA constants
│       ├── styles/global.css         # Responsive layouts, dark mode & print styles
│       ├── utils/                    # Client-side PDF export & isolated print helper
│       ├── components/               # AuthPage, Navbar, Sidebar, Contacts, Slip, Modals
│       └── dashboards/               # Staff, HOD, Principal, Facility, Accounts, Admin
│
├── package.json                      # Root scripts (for optional single-command run)
├── server.ts                         # Combined dev/prod server (Port 3000)
├── vite.config.ts                    # Root Vite config pointing to frontend/
└── README.md
```

---

## Run Locally in VS Code with MongoDB Compass

### 1. Prerequisites
Install these tools on your computer before starting:
1. **Node.js** (v20 LTS or newer) — verify with `node -v` and `npm -v`.
2. **VS Code** — open the downloaded & extracted project folder (`File -> Open Folder...`).
3. **MongoDB Community Server** + **MongoDB Compass** (MongoDB Compass usually bundles or connects to local `mongod` on port `27017`).

### 2. Set Up MongoDB Compass
1. Ensure the MongoDB local service is running on your machine (Windows Services: `MongoDB Server`, or macOS: `brew services start mongodb-community`).
2. Open **MongoDB Compass**.
3. Click **New Connection** and connect to:
   ```text
   mongodb://127.0.0.1:27017
   ```
4. Once connected, your app will automatically create and populate the **`atria_facilitycare`** database and its collections (`users`, `tickets`, `preventive_schedules`, `audit_logs`, `system_configs`) as soon as the backend starts!

---

### 3. Option A — Run Frontend & Backend Separately (Recommended for VS Code)

Open **two terminals** inside VS Code (`Ctrl + `` ` or `Terminal -> New Terminal`):

#### Terminal 1 — Start the Backend (`backend/`)
```bash
cd backend
cp .env.example .env
```
Open `backend/.env` and set your MongoDB Compass URI:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/atria_facilitycare
FRONTEND_ORIGIN=http://localhost:5173
NODE_ENV=development
```
*(On Windows Command Prompt, use `copy .env.example .env` instead of `cp`.)*

Install dependencies and start the backend API:
```bash
npm install
npm run dev
```
You should see:
`[DB] Connected to MongoDB (atria_facilitycare)`
`Atria FacilityCare Backend API running at http://localhost:5000`

#### Terminal 2 — Start the Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Vite starts the React app at:
```text
http://localhost:5173
```
All `/api/*` calls are automatically proxied from `http://localhost:5173` to `http://localhost:5000`.

---

### 4. Option B — Run Both Together in One Terminal (Root)

If you prefer a single terminal from the root folder:
1. Create a root `.env` file (`cp .env.example .env`) and set:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/atria_facilitycare
   NODE_ENV=development
   ```
2. Install & start:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

---

## Inspecting Data in MongoDB Compass

After starting the backend and creating an account or requisition in the browser:
1. Go to **MongoDB Compass** and click the **Refresh** icon next to Databases.
2. Open **`atria_facilitycare`** to inspect live documents across:
   - `users` — Staff, HOD, Principal, Facility Supervisor, Accounts & Admin accounts
   - `tickets` — Requisitions, approvals, cost estimates, vouchers & disbursements
   - `preventive_schedules` — Recurring campus maintenance schedules
   - `audit_logs` — Timestamped security & workflow actions
   - `system_configs` — Portal branding, UI settings, support contact desks, departments & categories

*(Note: If you previously had records in `backend/data/store.json`, the backend automatically imports them into MongoDB the first time it connects to an empty database.)*

---

## First-Time Login & Admin Setup

1. **System Administrator Portal**: Double-click the **Atria Institute of Technology** crest logo on the Sign-In card to open the Admin Portal (you can optionally lock it with an Admin PIN under **Admin -> Settings**).
2. **Create Institutional Role Accounts**: Inside **Admin -> Users**, provision accounts for `HOD`, `PRINCIPAL`, `FACILITY_SUPERVISOR`, and `ACCOUNTS` (or `STAFF`).
3. **Configure Campus Support Contacts**: Inside **Admin -> Settings -> Campus Helpdesk & Support Contacts**, enter official Facility, Accounts, Principal, and Emergency numbers/emails so they appear across every dashboard's Contact Directory.
4. **Staff Self-Registration**: Faculty/Staff can click the **Register** tab on the Sign-In page to create their own account immediately.

---

## Production Build

```bash
# Separate production build
cd frontend && npm run build
cd ../backend && npm start

# Or root combined production build
npm run build
npm start
```

# Findora — AI-Assisted Lost & Found Portal

**Findora** is a web-based lost-and-found portal built on the **MERN stack** with **AI-assisted text matching**. It centralizes lost and found reports, makes listings searchable and filterable, surfaces advisory AI-matched candidates for lost items, and enforces a structured claim-and-recovery workflow.

> **Source of Truth:** See [`docs/`](./docs/README.md) for the complete MVP specification (PRD, HLD, LLD, Data Model, API Spec, and Security/Testing/Accessibility plan).

---

## Key Features (MVP Scope)

- **Authentication & Roles:** Registration, login, logout, HttpOnly cookie/JWT sessions, and role-based access (`guest`, `user`, `admin`).
- **Lost & Found Reporting:** Create, edit, and close/delete lost and found item reports with optional externally hosted images.
- **Browse & Search:** Public listing discovery with keyword search, category/type/location/status filters, and pagination.
- **AI-Assisted Matching:** On-demand, advisory comparison between a user's active lost report and eligible active found candidates via an isolated backend AI adapter.
- **Controlled Claim Workflow:** Ownership verification claims against active found items, owner accept/reject decisions, claimant cancellation, and coordinated recovery states.
- **Admin Moderation:** Protected moderation controls for listings and user account statuses (`active` / `suspended`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, React Router |
| **Backend** | Node.js, Express 4 (Modular Monolith REST API) |
| **Database** | MongoDB, Mongoose |
| **Tooling** | Nodemon, Prettier, Jest |
| **External Services** | Local Upload Storage (`/uploads/items`), Gemini API (AI Matching) |

---

## Architectural Flow

### 1. System & Modular Monolith Architecture

Findora uses a client-server modular monolith architecture. The React SPA communicates exclusively with the Express REST API (`/api/v1`), which enforces all validation, authentication, ownership, and state transitions before interacting with MongoDB, external image storage, or the AI provider adapter.

```mermaid
flowchart TD
  User["Guest / Registered User / Admin"] --> FE["React SPA (Vite)"]
  FE -->|"REST JSON /api/v1"| API["Express API Server"]

  subgraph Backend["Backend Modular Monolith (backend/src)"]
    API --> MW["Middleware (Auth, Validation, Rate Limit, Error Handler)"]
    MW --> Health["Health Module"]
    MW --> Auth["Auth & User Module"]
    MW --> Items["Items & Search Module"]
    MW --> Matching["Matching Module"]
    MW --> Claims["Claims Module"]
    MW --> Admin["Admin Module"]
  end

  Auth --> DB[("MongoDB")]
  Items --> DB
  Matching --> DB
  Claims --> DB
  Admin --> DB

  Items --> ImgAdapter["Image Storage Adapter"]
  Matching --> AIAdapter["AI Provider Adapter"]
```

### 2. Backend Request Layering

Every backend feature follows a strict unidirectional flow (`docs/02_LLD.md`):

```mermaid
flowchart LR
  Req["HTTP Request"] --> Route["Route"]
  Route --> Middleware["Middleware (Auth / Validate / Rate Limit)"]
  Middleware --> Controller["Controller (Thin HTTP Translation)"]
  Controller --> Service["Service (Business Rules & Ownership)"]
  Service --> Model["Mongoose Model"]
  Service --> Adapter["External Adapter (AI / Image)"]
  Controller -->|"ApiResponse"| Res["HTTP Response"]
  Middleware -->|"ApiError"| Err["Global Error Handler"]
  Service -->|"ApiError"| Err
```

### 3. AI Matching & Claim Recovery Flow

AI matching is strictly **advisory**—it never mutates database state or creates claims automatically.

```mermaid
sequenceDiagram
  actor Owner as Lost Item Owner
  participant FE as React Frontend
  participant API as Express API
  participant DB as MongoDB
  participant AI as AI Provider Adapter

  Owner->>FE: Request matches for active lost item
  FE->>API: POST /api/v1/matches/:lostItemId
  API->>DB: Verify ownership & retrieve bounded active found candidates
  API->>AI: Send sanitized, untrusted data payload
  AI-->>API: Structured candidate scores & reasons
  API->>DB: Revalidate candidate item eligibility
  API-->>FE: Return advisory match suggestions

  Owner->>FE: Submit verification message on found item
  FE->>API: POST /api/v1/claims
  API->>DB: Validate active found item & prevent duplicate pending claim
  API-->>FE: Claim created (pending)
```

---

## Data Models & Lifecycles

### Entity-Relationship Diagram

The MVP persistence layer consists of three core collections: `User`, `Item`, and `Claim` (`docs/03_DATA_MODEL.md`).

```mermaid
erDiagram
  USER ||--o{ ITEM : "authors (userId)"
  USER ||--o{ CLAIM : "submits (claimantId)"
  USER ||--o{ CLAIM : "reviews (ownerId)"
  ITEM ||--o{ CLAIM : "receives (itemId)"

  USER {
    ObjectId _id
    string name
    string email
    string passwordHash
    string role "user | admin"
    string profileImageUrl
    string accountStatus "active | suspended"
    date createdAt
    date updatedAt
  }

  ITEM {
    ObjectId _id
    ObjectId userId
    string type "lost | found"
    string title
    string description
    string category
    string location
    date eventDate
    string imageUrl
    string status "active | claimed | recovered | closed"
    date deletedAt
    date createdAt
    date updatedAt
  }

  CLAIM {
    ObjectId _id
    ObjectId itemId
    ObjectId claimantId
    ObjectId ownerId
    string message
    string status "pending | accepted | rejected | cancelled"
    date decidedAt
    date createdAt
    date updatedAt
  }
```

### Item & Claim State Lifecycles

```mermaid
stateDiagram-v2
  [*] --> active : Report created (Lost or Found)
  active --> claimed : Found item claim accepted
  active --> recovered : Lost item confirmed recovered
  active --> closed : Closed by owner or admin
  claimed --> recovered : Handover confirmed
  closed --> active : Reopened by owner
  recovered --> [*] : Terminal in MVP
```

```mermaid
stateDiagram-v2
  [*] --> pending : Claim submitted
  pending --> accepted : Listing owner accepts (item moves to claimed)
  pending --> rejected : Listing owner rejects
  pending --> cancelled : Claimant cancels
  accepted --> [*]
  rejected --> [*]
  cancelled --> [*]
```

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── adapters/           # External AI & image provider adapters
│   │   ├── config/             # Environment & MongoDB connection (env.js, db.js)
│   │   ├── controllers/        # Thin HTTP controllers (health.controller.js)
│   │   ├── middleware/         # Error & 404 handlers
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # Express route definitions (/api/v1)
│   │   ├── services/           # Business logic layer
│   │   ├── utils/              # ApiError, ApiResponse, asyncHandler
│   │   ├── validators/         # Request validation
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # Entry point
│   ├── .env.example
│   ├── .prettierrc
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable UI components (Navbar.jsx)
│   │   ├── features/           # Feature-specific UI modules
│   │   ├── hooks/              # Custom React hooks
│   │   ├── layouts/            # Page layouts (MainLayout.jsx)
│   │   ├── pages/              # Route pages (Home.jsx)
│   │   ├── services/           # API client (api.js)
│   │   ├── utils/              # Frontend helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── .prettierrc
│   ├── vite.config.js          # Proxies /api to http://localhost:5000
│   └── package.json
└── docs/                       # Full MVP documentation pack
```

---

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended; tested on v24)
- **MongoDB** (local instance or MongoDB Atlas)

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

The API server runs at `http://localhost:5000/api/v1` (health check: `GET /api/v1/health`).

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The React app runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### Available Scripts

| Workspace | Command | Description |
|---|---|---|
| `backend/` | `npm run dev` | Start Express server with `nodemon` |
| `backend/` | `npm start` | Start Express server in standard mode |
| `backend/` | `npm test` | Run backend unit & route tests with Jest |
| `backend/` | `npm run format` / `format:check` | Format or check `src/**/*.js` with Prettier |
| `frontend/` | `npm run dev` | Start Vite dev server |
| `frontend/` | `npm run build` | Build production bundle into `dist/` |
| `frontend/` | `npm run format` / `format:check` | Format or check `src/**/*.{js,jsx,css}` with Prettier |

---

## Production Deployment (Render + Vercel)

### 1. Database (MongoDB Atlas)
- Provision a MongoDB Atlas cluster (M0+ replica set — required for Mongoose multi-document ACID transactions on claim acceptance and admin moderation).
- Allow network access from Render (or `0.0.0.0/0` with strong database user credentials).

### 2. Backend on Render
Deploy directly using [`render.yaml`](./render.yaml) (or create a Web Service manually with Root Directory `backend`):
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `MONGODB_URI=<your-atlas-connection-string>`
  - `JWT_SECRET=<random-32+-character-secret>`
  - `JWT_EXPIRES_IN=7d`
  - `CLIENT_URL=https://<your-vercel-domain>.vercel.app` (supports comma-separated origins)
  - `COOKIE_SAME_SITE=none` (enables cross-site HttpOnly cookies over HTTPS between Vercel and Render)
  - `AI_API_KEY=<your-gemini-api-key>` (server-only; required to enable `/api/v1/matches/:lostItemId`)
  - `AI_MODEL=gemini-3.1-flash-lite` (optional, default `gemini-3.1-flash-lite`)
  - `AI_REQUEST_TIMEOUT=15000` (optional ms timeout `1000..60000`)
  - `AI_MATCH_CANDIDATE_LIMIT=20` (optional bounded pool size `1..30`)
  - `AI_MATCH_RESULT_LIMIT=5` (optional result cap `1..15`)

> **Note on Uploaded Images:** Findora stores uploaded item images locally under `backend/public/uploads/items`. Render's default filesystem is ephemeral across deploys; attach a Render Persistent Disk mounted at `backend/public/uploads` if uploaded files must persist across restarts.

> **AI Matching Scope & Limitations:** `POST /api/v1/matches/:lostItemId` is strictly **advisory**—similarity scores (`25..100`) reflect text/context similarity (`high >= 75`, `moderate >= 45`, `low >= 25`) rather than ownership probability. Only active `lost` listing owners can invoke it (rate-limited at 10 requests / 15 min per user). Candidate retrieval is deterministically bounded without persisting AI prompts or responses, and returning candidates are revalidated in MongoDB so claimed/closed/deleted items are excluded. Matching results are not cached server-side so newly posted found reports and status transitions are always reflected immediately.

### 3. Frontend on Vercel
Import the repository into Vercel and set **Root Directory** to `frontend`:
- **Framework Preset:** Vite (`npm run build`, output directory `dist`)
- **SPA Routing:** Configured in [`frontend/vercel.json`](./frontend/vercel.json) so direct visits and reloads to client routes (e.g. `/browse`, `/items/:id`, `/admin`) rewrite to `/index.html`.
- **Environment Variable:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`

After Vercel gives you your production URL, make sure it is added to `CLIENT_URL` on Render so CORS and auth cookies succeed.

---

## Documentation Index

- [`docs/00_PRD.md`](./docs/00_PRD.md) — Product scope, user journeys, functional & non-functional requirements
- [`docs/01_HLD.md`](./docs/01_HLD.md) — High-level architecture, module boundaries, and design decisions
- [`docs/02_LLD.md`](./docs/02_LLD.md) — Backend layering, middleware, validation, and frontend component plan
- [`docs/03_DATA_MODEL.md`](./docs/03_DATA_MODEL.md) — MongoDB collections, indexes, state transitions, and privacy rules
- [`docs/04_API_SPEC.md`](./docs/04_API_SPEC.md) — REST API contracts, response envelopes, and access matrix
- [`docs/05_SECURITY_TESTING_ACCESSIBILITY.md`](./docs/05_SECURITY_TESTING_ACCESSIBILITY.md) — Security controls, accessibility baseline, and verification plan

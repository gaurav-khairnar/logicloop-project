# 🔁 LogicLoop — LeetCode-Style Competitive Coding Platform

> A full-stack competitive programming platform with real-time code execution, daily streak challenges, GitHub integration, and user engagement tracking.

[![Frontend](https://img.shields.io/badge/Frontend-React%2019-61dafb?logo=react)](https://reactjs.org/)
[![Backend](https://img.shields.io/badge/Backend-Express%205-green?logo=node.js)](https://expressjs.com/)
[![Database](https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb)](https://mongodb.com/)
[![Queue](https://img.shields.io/badge/Queue-BullMQ%20%2B%20Redis-red?logo=redis)](https://docs.bullmq.io/)
[![Docker](https://img.shields.io/badge/Execution-Docker-2496ED?logo=docker)](https://docker.com/)

---

## 📌 Project Overview

LogicLoop is a platform where users can:
- 🧠 Browse and solve coding problems (Easy / Medium / Hard)
- ▶️ Execute code in **Python, Java, and C++** using an isolated Docker sandbox
- 🔥 Maintain **daily coding streaks** with a deterministic daily challenge
- 📊 Track their **activity, profile, and solve history**
- 🐙 Push accepted solutions directly to their **GitHub repository**

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│            Browser (React 19)           │
│  Pages: Home, Problems, Problem IDE,    │
│         Profile, Activity               │
└────────────────┬────────────────────────┘
                 │ HTTP REST API
┌────────────────▼────────────────────────┐
│         Express 5 Backend (Node.js)     │
│  Routes: /auth /problems /judge         │
│          /streak /user /github          │
│                                         │
│  Judge Pipeline:                        │
│  API → BullMQ Queue → Worker → Docker  │
└───────┬──────────────┬──────────────────┘
        │              │
   MongoDB          Redis (BullMQ)
   (data)           (job queue)
        │
   Docker Engine
   (sandboxed execution)
```

**Key Design Decisions:**
- Code execution is **queued via BullMQ** so the API never blocks on slow Docker runs
- **Frontend never computes verdicts** — all AC/WA/TLE/RE decisions come from the backend judge
- Streak selection is **deterministic from the date** so all users get the same daily problem
- GitHub push uses **OAuth token stored per-user** in MongoDB

---

## 📂 Folder Structure

```
logicloop-project/          ← Git repo root (branch: gk_commits)
├── public/
├── src/
│   ├── assets/             ← Logo, images
│   ├── components/
│   │   ├── Navbar.js       ← Global nav with streak chip
│   │   ├── Footer.js
│   │   ├── GitHubConnect.js
│   │   └── solver/         ← IDE sub-components
│   ├── context/
│   │   └── AuthContext.js  ← Global auth + streak state
│   ├── pages/
│   │   ├── Home.js
│   │   ├── ProblemList.js  ← Problems browser + daily banner
│   │   ├── ProblemPage.js  ← Full IDE workspace
│   │   ├── Profile.js
│   │   ├── Activity.js
│   │   ├── Login.js
│   │   └── Signup.js
│   ├── services/
│   │   └── githubService.js
│   └── utils/
│       └── persistence.js  ← localStorage helpers
├── package.json
└── .gitignore

backend/                    ← (branch: gk_commits_backend)
├── controllers/
│   └── judgeController.js  ← Core execution logic
├── middleware/
│   └── auth.js             ← JWT verification
├── models/
│   ├── User.js
│   └── Problem.js
├── queues/                 ← BullMQ queue setup
├── routes/
│   ├── auth.js
│   ├── judgeRoutes.js      ← POST /api/judge/execute
│   ├── problemRoutes.js
│   ├── streakRoutes.js     ← GET /api/streak/today, POST /api/streak/solve
│   ├── userRoutes.js
│   └── githubRoutes.js
├── workers/
│   └── judgeWorker.js      ← Processes Docker execution jobs
├── docker/                 ← Docker images for sandboxed execution
├── execution/              ← Execution engine
├── server.js               ← Express app entry point
├── mongo.js                ← MongoDB connection
├── seed-problems.js        ← Seed script for problems DB
├── .env.example
└── .gitignore
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router v7, Monaco Editor |
| Styling | Vanilla CSS (component-scoped) |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Job Queue | BullMQ + Redis (ioredis) |
| Code Execution | Docker (dockerode) |
| GitHub Integration | GitHub REST API (OAuth token) |

---

## ⚙️ Installation Guide

### Prerequisites

Make sure these are installed:
- [Node.js 18+](https://nodejs.org/)
- [MongoDB](https://mongodb.com/try/download/community) (local or Atlas URI)
- [Redis](https://redis.io/download/) (local or managed)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Git

### 1️⃣ Clone the Repository

```bash
# Clone the repo
git clone https://github.com/Saee1410/logicloop-project.git
cd logicloop-project
```

### 2️⃣ Backend Setup

```bash
# Switch to backend branch
git checkout gk_commits_backend

# Navigate to backend folder
cd backend

# Install dependencies
npm install

# Create your environment file
copy .env.example .env        # Windows
# cp .env.example .env        # Linux/Mac

# Edit .env with your actual values (MongoDB URI, JWT secret, etc.)
# See Environment Variables section below
```

### 3️⃣ Frontend Setup

```bash
# Switch to frontend branch (in a separate terminal / clone)
git checkout gk_commits

# Install dependencies
npm install
```

### 4️⃣ Environment Variables

Edit `backend/.env` with the following values:

```env
MONGO_URI=mongodb://localhost:27017/logicloop
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5000
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
GITHUB_CLIENT_ID=your_github_oauth_client_id
GITHUB_CLIENT_SECRET=your_github_oauth_client_secret
NODE_ENV=development
```

> ⚠️ **Never commit your `.env` file**. It is excluded by `.gitignore`.

---

## 🚀 How to Run the Project

### Step 1 — Start MongoDB

```bash
# If running locally (not Atlas):
mongod
```

### Step 2 — Start Redis

```bash
# Windows (via WSL or Redis Windows port):
redis-server

# Or use Docker:
docker run -d -p 6379:6379 redis
```

### Step 3 — Seed the Database (first time only)

```bash
cd backend
node seed-problems.js
```

### Step 4 — Start the Backend

```bash
cd backend
npm run dev
# Server starts at http://localhost:5000
```

### Step 5 — Start the BullMQ Worker (separate terminal)

```bash
cd backend
npm run start:worker
# Worker listens for code execution jobs
```

### Step 6 — Start the Frontend

```bash
cd logicloop-project
npm run dev
# App starts at http://localhost:3000
```

---

## 🔌 API Reference

### Auth

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login and get JWT |

### Problems

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/problems` | List all problems |
| GET | `/api/problems/:id` | Get a single problem |

### Judge (Code Execution)

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/judge/execute` | `{ problemId, code, language, mode }` | Run or submit code |

`mode`: `"RUN"` (visible test cases) or `"SUBMIT"` (all test cases)

`language`: `"python"` \| `"java"` \| `"cpp"`

**Response:**
```json
{
  "verdict": "AC",
  "passed": 5,
  "total": 5,
  "performance": {
    "executionMs": 142,
    "peakMemKb": 18432
  }
}
```

### Streak

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/streak/today` | Today's challenge + current streak |
| POST | `/api/streak/solve` | Mark today's challenge solved |
| GET | `/api/streak/status` | Get current streak status |

### User & GitHub

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/user/profile` | Get full user profile |
| GET | `/api/github/connect` | Connect GitHub OAuth |

> All protected endpoints require `Authorization: Bearer <token>` header.

---

## 🧪 Testing

### Backend Tests

```bash
cd backend

# Run judge test suite
npm test

# Or specifically:
npm run test:judge

# Queue integration test
npm run test:queue
```

---

## 🤝 Contribution Guide

### Branch Workflow

| Branch | Purpose |
|---|---|
| `master` | Stable base — do not push directly |
| `gk_commits` | Frontend (React) development |
| `gk_commits_backend` | Backend (Node.js/Express) development |

### Step-by-Step PR Process

```bash
# 1. Pull latest changes
git checkout gk_commits          # or gk_commits_backend
git pull origin gk_commits

# 2. Make your changes
# ... edit files ...

# 3. Stage and commit
git add .
git commit -m "feat: short description of your change"

# 4. Push your branch
git push origin gk_commits

# 5. Open a Pull Request on GitHub
# Target: master (or a shared integration branch)
```

### Commit Message Convention

```
feat:     New feature
fix:      Bug fix
refactor: Code restructuring (no behavior change)
docs:     Documentation update
style:    Formatting, missing semi-colons (no logic change)
test:     Adding or updating tests
chore:    Build process, dependency updates
```

---

## ⚠️ Common Errors & Fixes

| Error | Cause | Fix |
|---|---|---|
| `ECONNREFUSED 6379` | Redis not running | Start Redis: `redis-server` or `docker run -d -p 6379:6379 redis` |
| `MongoServerError: connect ECONNREFUSED` | MongoDB not running | Start mongod or check Atlas URI in `.env` |
| `fatal: detected dubious ownership` | Git Windows permission issue | Run: `git config --global --add safe.directory <path>` |
| `Cannot find module 'dotenv'` | Dependencies not installed | Run `npm install` in `/backend` |
| `Docker execution timeout` | Docker not running | Start Docker Desktop before running backend |
| `403 Forbidden` on GitHub push | GitHub token expired | Reconnect GitHub via "Connect GitHub" in navbar |
| `Non-fast-forward` on push | Remote has newer commits | Run `git pull --rebase origin <branch>` first |

---

## 📈 Future Improvements

- [ ] **Leaderboard** — global and weekly ranking by problems solved
- [ ] **Contest Mode** — timed problem sets with live standings
- [ ] **AI Hints** — auto-generated hints using LLM
- [ ] **WebSocket Verdicts** — real-time judge feedback instead of polling
- [ ] **Multi-language expansion** — Rust, Go, TypeScript
- [ ] **Mobile-responsive IDE** — touch-friendly code editor
- [ ] **Email notifications** — streak reminders

---

## 👥 Contributors

| Name | Role | Branch |
|---|---|---|
| Gaurav Khalse | Full-Stack Developer | `gk_commits`, `gk_commits_backend` |
| Saee | Project Lead | `master` |

---

<div align="center">
  <sub>Built with ❤️ by the LogicLoop team</sub>
</div>

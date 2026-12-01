# TalentLens AI — AI Resume Analyzer & Job Matcher

[![MERN Stack](https://img.shields.io/badge/Stack-MERN%20%2B%20Vite%20%2B%20Tailwind-6366f1.svg)](https://github.com)
[![Google Gemini](https://img.shields.io/badge/LLM-Gemini%203%20Flash%20Preview-4f46e5.svg)](https://ai.google.dev/)
[![Embeddings](https://img.shields.io/badge/Vector-gemini--embedding--001-3b82f6.svg)](https://ai.google.dev/)
[![License: Educational Use](https://img.shields.io/badge/License-Educational%20%26%20Informational%20Use-emerald.svg)](LICENSE)

**TalentLens AI** is a production-grade, full-stack B2B SaaS web application designed for candidates and technical recruiters. It replaces legacy keyword-stuffing ATS systems with a **Dual-Engine Hybrid AI Evaluation Architecture** combining **Vector Embeddings (`gemini-embedding-001`)** and **Structured LLM Reasoning (`gemini-3-flash-preview`)**.

---

## Live Deployment

- **Live Frontend (Vercel):** `https://talent-lens-ai-wine.vercel.app`
- **Live Backend API (Render):** `https://talentlens-ai-opcu.onrender.com`
- **GitHub Repository:** `https://github.com/FaisalShahbaz383/TalentLens-AI.git`

---

## Key Features

- **Candidate Dashboard:**
  - Drag-and-drop PDF resume upload (max 5MB with automated text extraction).
  - Dual matching mode: evaluate against **Live Recruiter Job Openings** or **Paste Any Custom Job Description**.
  - Multi-step live analysis pipeline (*"Extracting PDF text..."* $\rightarrow$ *"Computing vector embeddings & AI feedback..."*).
  - 3 dynamic SVG score gauges: **Final Match Score (%)**, **ATS Resume Score (/100)**, and **Semantic Embedding Similarity (%)**.
  - Interactive **Skill Gap Matrix**: Verified matched skills vs. missing critical competencies.
  - Section-by-section qualitative audit (Summary, Experience, Skills, Education).
  - 4 high-impact, one-click copyable resume bullet rewrites tailored to the role.
  - Persistent submission history tracking.

- **Recruiter Dashboard:**
  - **Post New Job Modal:** Title, company, location, comma-separated skill tags, and full requirements.
  - **Delete Job & Cascade Clean:** One-click job deletion with cascading removal of linked applications.
  - **Ranked Applicant Leaderboard:** Automatically ranks candidate resumes (`#1, #2, #3...`) by **Final Match Score**.
  - **Full AI Report Drawer:** Instant inspection of any applicant's complete vector similarity, ATS score, missing skills, and section critiques.
  - Live applicant search and candidate filtering.

---

## Hybrid AI Scoring Methodology

$$\text{Final Match Score} = \text{Math.round}\left( 0.40 \times \text{Embedding Similarity} + 0.60 \times \left( \frac{\text{ATS Score} + \text{Role Fit Score}}{2} \right) \right)$$

1. **40% Vector Space Embedding Proximity (`gemini-embedding-001`):**
   Computes exact cosine similarity:
   $$\cos(\theta) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\|_2 \|\mathbf{B}\|_2}$$
   Normalized to a $0-100\%$ scale. Captures latent domain proximity and context.
2. **60% Deterministic LLM Evaluation (`gemini-3-flash-preview`):**
   Audits formatting clarity, action verbs, STAR quantifiable impact, and hard technical skills.
3. **Graceful Fallback:**
   If `GEMINI_API_KEY` is not configured, the system seamlessly transitions to an intelligent local heuristic engine so the entire app operates flawlessly out of the box.

For complete architectural prompts and benchmark tables, see [AI_EVALUATION.md](./AI_EVALUATION.md).

---

## Monorepo Project Structure

```
TalentLens AI/
├── backend/
│   ├── config/
│   │   └── db.js                  # Mongoose MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Register, Login, Profile (Me)
│   │   ├── jobController.js       # CRUD Jobs & Ranked Candidate Leaderboard
│   │   └── analysisController.js  # PDF Text Extract + AI Matching + Submissions
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT Verification & Role Authorization
│   │   └── uploadMiddleware.js    # Multer Memory Storage & PDF Filtering
│   ├── models/
│   │   ├── User.js                # User Auth & Roles (candidate / recruiter)
│   │   ├── Job.js                 # Job Postings & Required Skills
│   │   └── Application.js         # Evaluations, Scores & Section Audits
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth
│   │   ├── jobRoutes.js           # /api/jobs
│   │   └── analysisRoutes.js      # /api/analyze
│   ├── services/
│   │   └── aiService.js           # PDF Parsing, Gemini Flash & Embeddings
│   ├── .env.example
│   ├── package.json
│   └── server.js                  # Express API server entrypoint
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js           # Axios client with JWT interceptor
│   │   ├── components/
│   │   │   ├── CircularGauge.jsx  # Animated SVG score progress gauges
│   │   │   ├── Navbar.jsx         # Navigation, user pill & logout
│   │   │   ├── ProtectedRoute.jsx # Role-based router guards
│   │   │   └── ReportDrawer.jsx   # Candidate full report inspection drawer
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # User session & authentication state
│   │   ├── pages/
│   │   │   ├── Login.jsx          # User login screen
│   │   │   ├── Register.jsx       # Account registration & role selection
│   │   │   ├── CandidateWorkspace.jsx # PDF analyzer, scores, rewrites & history
│   │   │   └── RecruiterDashboard.jsx # Post jobs, delete jobs & ranked pipeline
│   │   ├── App.jsx                # Router & toast configuration
│   │   ├── index.css              # Tailwind CSS directives
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json                # Vercel SPA rewrites configuration
│   └── vite.config.js
│
├── .gitignore
├── AI_EVALUATION.md               # Detailed evaluation & prompts document
└── README.md                      # Project documentation & guide
```

---

## Quick Start (Local Setup)

### Prerequisites
- **Node.js** (v18+ or v24+)
- **npm** (v9+)
- **MongoDB** (running locally on port `27017` or a MongoDB Atlas URI)
- Optional: **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))

---

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
```

Edit `backend/.env` as desired:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/talentlens
JWT_SECRET=talentlens_jwt_secret_dev_production_key_2025
GEMINI_API_KEY=your_gemini_api_key_here
CLIENT_URL=http://localhost:5173
```
*(If `GEMINI_API_KEY` is left blank, the app will run with the intelligent heuristic fallback engine without error).*

Start the backend server:
```bash
# Development (with Node file watch)
npm run dev

# Or standard production start
npm start
```
The backend will run on `http://localhost:5000`. Health check: `http://localhost:5000/`.

---

### 2. Frontend Setup

In a new terminal window:

```bash
cd frontend

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
```

Edit `frontend/.env` (default is already configured):
```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:
```bash
npm run dev
```

Open your browser to: **`http://localhost:5173`**

---

## API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Route | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register new candidate or recruiter | Public |
| `POST` | `/api/auth/login` | Authenticate with email and password | Public |
| `GET` | `/api/auth/me` | Fetch currently authenticated user session | JWT Bearer |

### Jobs (`/api/jobs`)
| Method | Route | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/jobs` | Public list of open job postings (`?search=`) | Public |
| `POST` | `/api/jobs` | Create a new job posting | Recruiter Only |
| `DELETE` | `/api/jobs/:id` | Delete job posting & cascade delete applications | Recruiter Only |
| `GET` | `/api/jobs/recruiter/my-jobs` | List recruiter's jobs with applicant counts | Recruiter Only |
| `GET` | `/api/jobs/:id/candidates` | Candidate applications sorted by `finalMatchScore` desc | Recruiter Only |

### Resume Analysis (`/api/analyze`)
| Method | Route | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/analyze/match` | Upload PDF resume, extract text, run hybrid AI analysis | Candidate Only |
| `GET` | `/api/analyze/my-submissions` | List candidate's past resume evaluations | Candidate Only |

---

## Production Deployment

### Frontend (Vercel)
The `frontend/` directory includes `vercel.json` configured with SPA routing rewrites:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
Set `VITE_API_URL` to your production backend URL (e.g., `https://talentlens-ai-opcu.onrender.com/api`).

### Backend (Render / Railway / Fly.io / DigitalOcean)
Set environment variables:
- `MONGO_URI`: MongoDB Atlas connection string.
- `JWT_SECRET`: High-entropy 256-bit secret.
- `GEMINI_API_KEY`: Production Google AI Studio API key.
- `CLIENT_URL`: URL of the deployed frontend.
- `NODE_ENV`: `production`.

---

## License

Copyright (c) 2026 Muhammad Faisal Shahbaz. This repository is provided for educational, portfolio evaluation, and informational purposes only. See the [LICENSE](LICENSE) file for full terms.

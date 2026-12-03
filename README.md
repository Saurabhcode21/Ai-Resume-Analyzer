# PrepAI — AI Resume Analyzer & Interview Preparation Platform

**PrepAI** is a full-stack MERN + Google Gemini AI web application that analyzes a candidate's **PDF resume**, **target job description**, and **self-description** to generate a structured, personalized interview preparation report.

> **Repository:** [Saurabhcode21/Ai-Resume-Analyzer](https://github.com/Saurabhcode21/Ai-Resume-Analyzer)  
> **Live Deployment (Render):** `https://prepai-genai.onrender.com`

---

## Features

- **Guest-Friendly Home Workspace:** Visitors can explore the Home page and draft inputs immediately; generating an AI report prompts sign-in while preserving their typed Job Description and Self Description.
- **In-Memory PDF Resume Parsing:** Drag-and-drop or browse PDF uploads (up to `3 MB`) using `multer.memoryStorage()` and `pdf-parse` without writing temporary files to disk.
- **Structured Gemini AI Reports:** Uses `@google/genai` with `responseSchema` (`application/json`) to guarantee consistent output:
  - **Match Score (`0–100%`):** Color-coded circular readiness gauge (`Strong Fit`, `Moderate Fit`, `Needs Focus`).
  - **Skill Gaps:** Prioritized competencies tagged by severity (`high`, `medium`, `low`).
  - **Technical & Behavioral Q&A:** Role-specific questions paired with **Interviewer Intention**, **Recommended Answer / Approach**, and an interactive **Practice Mode** to hide/reveal answers while self-quizzing.
  - **Day-Wise Preparation Plan:** Multi-day focus schedule with interactive task checkboxes.
- **Resilient AI Inference:** Built-in exponential backoff retries and automatic model fallback (`gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3.5-flash-lite`) for transient `503` / `429` spikes.
- **Saved Report History & Print/PDF Export:** Reopen any previously generated report from the **Past Reports** drawer or print/save a clean report via browser PDF export.
- **Complete Authentication & Password Reset:**
  - Registration, Login, and Logout confirmation modal backed by `bcryptjs` password hashing, `1d` JWTs (`httpOnly` cookies + `Authorization: Bearer` header), and a MongoDB token blacklist (`blacklistTokens`).
  - **Forgot Password & Reset Password:** SHA-256 hashed 15-minute reset tokens via `/forgot-password` and `/reset-password/:token`, with optional email delivery via [Resend](https://resend.com) (`RESEND_API_KEY`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 8, Axios, Sass (SCSS), ESLint |
| **Backend** | Node.js (`>=22.12.0 <25.0.0`), Express 5, Mongoose 9, Multer, `pdf-parse` |
| **Authentication** | `bcryptjs`, `jsonwebtoken`, `cookie-parser`, MongoDB Token Blacklist |
| **AI Engine** | `@google/genai` (`gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`) |
| **Database** | MongoDB / MongoDB Atlas |
| **Deployment** | Render Blueprint (`render.yaml`), Vercel (`vercel.json`), Netlify (`_redirects`) |

---

## Project Structure

```text
GenAi/
├── package.json                      # Root build & start scripts for full-stack deployment
├── render.yaml                       # Render Blueprint configuration
├── .gitignore                        # Excludes node_modules, .env secrets, and dist builds
├── Backend/
│   ├── server.js                     # Entry point (dotenv, DB connection, HTTP server)
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── app.js                    # Express 5 app, dynamic CORS, /api/health, SPA static serving
│       ├── config/db.js              # MongoDB connection via Mongoose
│       ├── Controllers/
│       │   ├── auth.Controller.js    # Register, Login, Logout, GetMe, Forgot & Reset Password
│       │   └── Interview.Controller.js # Generate, fetch by ID, and list interview reports
│       ├── middlewares/
│       │   ├── auth.middleware.js    # JWT verification + blacklist token check
│       │   └── file.middleware.js    # Multer memoryStorage (3 MB PDF limit)
│       ├── models/
│       │   ├── user.model.js         # User schema + resetPasswordToken / resetPasswordExpires
│       │   ├── blacklist.model.js    # Revoked JWT collection
│       │   └── interviewreport.model.js # Structured AI report schema
│       ├── routes/
│       │   ├── auth.routes.js        # /api/auth/*
│       │   └── Interview.routes.js   # /api/interview/*
│       └── services/
│           └── ai.service.js         # Gemini client, retry/fallback loop, JSON schema
└── Frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── vercel.json                   # Vercel SPA rewrite rules
    ├── public/_redirects             # Netlify SPA redirect rules
    └── src/
        ├── App.jsx                   # AuthProvider + InterviewProvider + RouterProvider
        ├── app.routes.jsx            # /, /login, /register, /forgot-password, /reset-password/:token
        ├── style.scss                # Global theme tokens & session loader
        └── features/
            ├── auth/                 # Login, Register, ForgotPassword, ResetPassword, Protected, auth.api.js
            └── interview/            # Home, ReportOutput, LogoutModal, Context, useInterview, interview.api.js
```

---

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Create user account, set `httpOnly` cookie & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, set `httpOnly` cookie & return JWT |
| `POST` / `GET` | `/api/auth/logout` | Cookie / Bearer | Blacklist current JWT and clear auth cookie |
| `GET` | `/api/auth/getme` | Protected (`authUser`) | Fetch logged-in user profile |
| `POST` | `/api/auth/forgot-password` | Public | Generate 15-min password reset token (sends email via Resend if configured) |
| `POST` | `/api/auth/reset-password/:token` | Public | Verify reset token and update password hash |

### Interview Reports (`/api/interview`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/interview` | Protected (`authUser`) | Upload optional PDF resume + JD + self-description, run Gemini AI, save & return report |
| `GET` | `/api/interview/` | Protected (`authUser`) | Fetch all saved interview reports for the current user (newest first) |
| `GET` | `/api/interview/report/:interviewId` | Protected (`authUser`) | Fetch a single saved interview report by ID |

### System

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check returning `{ status: "ok", timestamp }` |

---

## Local Development Setup

### Prerequisites
- **Node.js** `22.x` or `24.x` (`>=22.12.0 <25.0.0`)
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas))
- **Google Gemini API Key** ([Google AI Studio](https://aistudio.google.com/))

### 1. Clone the Repository
```bash
git clone https://github.com/Saurabhcode21/Ai-Resume-Analyzer.git
cd Ai-Resume-Analyzer
```

### 2. Configure Environment Variables

Create `Backend/.env` based on [Backend/.env.example](Backend/.env.example):
```env
PORT=3000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_jwt_key
GOOGLE_GENAI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash

# Optional email delivery for password resets (https://resend.com)
RESEND_API_KEY=
EMAIL_FROM=PrepAI <onboarding@resend.dev>
DISABLE_RESET_LINK_PREVIEW=false

# CORS origin for local Vite dev server
CLIENT_URL=http://localhost:5173
```

*(Optional)* Create `Frontend/.env` based on [Frontend/.env.example](Frontend/.env.example):
```env
VITE_API_URL=http://localhost:3000
```

### 3. Install Dependencies & Run

In **Terminal 1 (Backend)**:
```bash
cd Backend
npm install
npm run dev
```
Backend runs on `http://localhost:3000`.

In **Terminal 2 (Frontend)**:
```bash
cd Frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## Deployment

### Option 1: Single-Service Full-Stack on Render (Recommended)
This repository includes a root [package.json](package.json) and [render.yaml](render.yaml) Blueprint that builds the React frontend and serves it directly from Express.

1. In **MongoDB Atlas → Network Access**, allow access from `0.0.0.0/0` (or Render's outbound IPs).
2. On [Render](https://dashboard.render.com), create a **New Blueprint** (or **Web Service**) connected to this repository:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set the required environment variables in Render:
   - `NODE_ENV=production`
   - `SERVE_FRONTEND=true`
   - `MONGO_URI`
   - `JWT_SECRET`
   - `GOOGLE_GENAI_API_KEY`
   - `GEMINI_MODEL=gemini-3.8-flash`
   - *(Optional)* `RESEND_API_KEY` and `EMAIL_FROM`

### Option 2: Split Hosting (Vercel / Netlify Frontend + Render Backend)
- **Backend (Render):** Root directory `Backend`, build `npm install`, start `node server.js`, with `SERVE_FRONTEND=false`, `CROSS_SITE_COOKIES=true`, and `CLIENT_URL=https://your-frontend-domain.com`.
- **Frontend (Vercel or Netlify):** Root directory `Frontend`, build `npm run build`, output `dist`, with `VITE_API_URL=https://your-backend-domain.onrender.com` (SPA rewrites are preconfigured in `Frontend/vercel.json` and `Frontend/public/_redirects`).

---

## Scripts

| Location | Command | Purpose |
| :--- | :--- | :--- |
| Root | `npm run build` | Installs Backend + Frontend (including devDependencies) and builds `Frontend/dist` |
| Root | `npm start` | Starts the Express backend (`node Backend/server.js`) |
| `Backend/` | `npm run dev` | Starts backend with `node --watch server.js` |
| `Frontend/` | `npm run lint` | Runs ESLint checks across `Frontend/` |
| `Frontend/` | `npm run build` | Builds production bundle to `Frontend/dist` |

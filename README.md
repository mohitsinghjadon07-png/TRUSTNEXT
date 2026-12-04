# TrustNext

TrustNext is a modern login-threat monitoring dashboard with a Next.js frontend and a Python + NumPy analysis API.

## Stack

- Next.js + React (web application)
- Node.js (Next.js runtime and package tooling)
- Framer Motion (React transitions and drawer animation)
- Anime.js (hero entrance animation)
- Lucide React (icons)
- FastAPI (Python analysis API)
- NumPy (risk statistics and numeric analysis)

## Project structure

```text
trustnext/
├── app/
│   ├── globals.css
│   ├── layout.jsx
│   └── page.jsx
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── sample-logins.csv
├── .env.example
├── .gitignore
├── next.config.mjs
└── package.json
```

## Run locally

### 1. Start the Python detection API

```bash
cd backend
python -m venv .venv
# Windows:
.venv\\Scripts\\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API health check: http://localhost:8000/health

### 2. Start the Next.js frontend

Open a second terminal in the project root:

```bash
npm install
```

Copy `.env.example` to `.env.local` and keep:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

## CSV format

Required columns: `timestamp`, `username`, `source_ip`, `success`.

Optional columns: `country`, `device_id`, `user_agent`.

Upload `backend/sample-logins.csv` from the dashboard to test the Python engine.

## Detection logic

The Python engine demonstrates and uses:
- Variables and functions for parsing, normalization, and risk scoring.
- Lists for event collections and per-event reasons.
- Tuples for immutable detection thresholds.
- Dictionaries for normalized event records and per-user/IP aggregation.
- NumPy arrays for success/failure rates and risk-score statistics.

The engine applies explainable heuristic signals: repeated failed attempts from an IP, source IPs shared across multiple usernames, new IP/device observations relative to earlier rows for the same username, and unusual UTC login hours.

**Important limitations:** This is a learning/demo heuristic engine, not a production SIEM or trained machine-learning model. CSV country fields are not independently verified geolocation. The current "new IP/device" baseline is derived only from the uploaded file. The sample dataset uses documentation IP ranges and must not be treated as real threat intelligence. Tune thresholds and validate false-positive rates before operational use.

## Deployment architecture

GitHub is for source control. GitHub Pages cannot run the Python API and is not the right host for this full-stack setup.

Recommended beginner-friendly deployment:
1. Push this project to a new GitHub repository.
2. Deploy the Next.js project on Vercel with `NEXT_PUBLIC_API_URL` set to your public Python API URL.
3. Deploy `backend/` as a Python web service on Render (start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`).
4. Restrict FastAPI CORS `allow_origins` to your actual Vercel domain before production.

For Render, set the backend root directory to `backend`, build command to `pip install -r requirements.txt`, and start command to `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## Before production

- Add authentication and role-based access control.
- Restrict CORS to the frontend origin.
- Add rate limiting, audit logging, and secure file handling.
- Do not upload real personal authentication logs to a public demo.
- Add a real geolocation provider if geographic anomaly detection is required.
- Calibrate risk scores against labeled data and measure false positives/false negatives.

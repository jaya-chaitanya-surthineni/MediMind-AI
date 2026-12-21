# MediMind AI - Intelligent Patient Health Record Analyzer

Upload medical reports (PDF/JPG/PNG), get plain-language summaries, see which values fall outside the **report's own** reference ranges,
track trends over time and ask questions answered from your own records.

> **Medical safety:** MediMind AI is educational only. It does not diagnose, treat, or replace a clinician, never recommends medication changes,
> and says so in the UI. All demo data is **fictional**.

<!-- Add screenshots to docs/screenshots/ and uncomment -->
<!-- ![Landing](docs/screenshots/landing.png) ![Dashboard](docs/screenshots/dashboard.png) ![Report](docs/screenshots/report.png) ![Trends](docs/screenshots/trends.png) ![Assistant](docs/screenshots/assistant.png) -->
*Screenshots: landing - dashboard - report analysis - trends - assistant (placeholders; add yours under `docs/screenshots/`).*

## Features
Landing page, register/login/logout with protected routes - dashboard - records (upload, filter, status, delete, download) - report analysis
(summary, high/low/normal values, source page references) - trends (interactive charts, date filter, ranges) - AI assistant with citations -
profile - settings (password, AI-privacy toggle, activity log, account deletion).

## Stack
React 18 + Vite + Tailwind + Recharts + React Router + Axios + Lucide - Java 17 / Spring Boot 3.2 (Web, Security, Data JPA, Validation) - JWT - MySQL 8 -
PDFBox 3 + Tess4J (Tesseract) - OpenAI Chat Completions (backend only).

## Run with Docker (recommended)
```bash
cp .env.example .env
# edit .env: set DB_PASSWORD, DB_ROOT_PASSWORD and JWT_SECRET  (openssl rand -base64 48)
docker compose up --build
```
Open http://localhost:3000 - log in with **demo@medimind.app / Demo@12345** (fictional patient with three 2025 reports).

## Run locally (no Docker)
Requirements: JDK 17+, Maven 3.9+, Node 20+, and either MySQL 8 or the built-in H2 profile. Optional: `tesseract-ocr` for scanned files.
```bash
# backend (terminal 1)
cd backend
export JWT_SECRET="$(openssl rand -base64 48)"
mvn spring-boot:run -Dspring-boot.run.profiles=h2        # H2 file DB, no MySQL needed
#  or MySQL:  mysql -u root -p < ../database/schema.sql  then
#  export DB_URL=... DB_USERNAME=... DB_PASSWORD=...  &&  mvn spring-boot:run

# frontend (terminal 2)
cd frontend && npm install && npm run dev                # http://localhost:5173
```

## Enable real AI (optional)
`export OPENAI_API_KEY=sk-...` (optionally `OPENAI_MODEL`) before starting the backend, or put it in `.env` for Docker.
The key is read only by the backend. **Without a key the app stays fully usable in demo mode**: summaries and chat replies are template-based,
prefixed `[SIMULATED ...]`, and shown with an amber "Simulated response - not AI analysis" banner. The same happens if a user turns off AI
processing in Settings or if the AI call fails validation.
Demo accounts: `demo@medimind.app / Demo@12345` (patient), `admin@medimind.app / Admin@12345` (aggregate stats only). Set `SEED_DEMO=false` in real use.

## Tests
```bash
cd backend && mvn test     # extractor, simulated/mocked AI, fake-OpenAI HTTP server, auth, upload, data-isolation integration tests (H2)
cd frontend && npm test    # Vitest + Testing Library
```
Sample files to upload: `sample-data/*.pdf` (text PDFs) and `sample-data/scanned-report-sample.png` (needs Tesseract).

## Project layout
```
frontend/  backend/  database/  sample-data/  docs/  docker-compose.yml  .env.example  README.md  LICENSE
```
See [docs/API.md](docs/API.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Publish to GitHub
```bash
cd medimind-ai
git init && git add . && git commit -m "Initial commit: MediMind AI"
git branch -M main
git remote add origin https://github.com/<your-user>/medimind-ai.git
git push -u origin main
```
Check `git status` first: `.env`, `data/`, `node_modules/` and `target/` are git-ignored. Never commit API keys.

## Limitations
Rule-based parsing handles common "name value unit range" lab layouts, not every report format; OCR quality depends on the scan; keyword retrieval
(no embeddings); JWT in `localStorage`; no login rate limiting; not a certified medical device and not HIPAA/GDPR-audited.

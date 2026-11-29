# LabQueue (STACK 2026 Semifinal MVP)

Full-stack real-time practicum queue management and TA triage platform built by **Team AADC** for **STACK 2026 (GDGoC ITB)**, Case 1: *Smarter Campus and Learning*.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, React Bits (`motion/react`), `qrcode.react`, `laravel-echo`, PWA (`manifest.webmanifest`)
- **Backend:** Laravel 13, MySQL, Laravel Reverb (WebSockets)
- **AI Engine:** Google Gemini API (`gemini-3.5-flash-lite` with strict 4s SLA timeout fallback, `gemini-embedding-2` for semantic vectors with `gemini-embedding-001` fallback)

## Completed Semifinal MVP Scope (4 Core Stages)
1. **On-Screen Lab PC QR Pairing (`/pc/[code]` & `/desk/[code]`) + No-Phone TA Approval (ACC):**
   - Each Lab PC monitor displays its own pairing QR on screen at `/pc/[code]` (like WhatsApp Web). Students scan the monitor QR via phone (5 seconds) to bind `desk_code`, `row`, and `col` to their Student ID (`NIM`).
   - Lab PCs automatically unlock into `/workspace` over WebSockets without retyping NIM, and the seat turns **Green (`Active PC`)** on the TA floor map.
   - Students without a phone can submit a **No-Phone Check-In Request** (`desk_checkin_requests`), which TAs approve with 1 tap on `/lab-map`.
2. **60-Second Socratic Hint AI (`/workspace`):**
   - Students choose a lab module (`C++`, `PHP/SQL`, or `Linux`) and paste their compiler/terminal error log.
   - `gemini-3.5-flash-lite` returns 1 logical guiding question without code spoilers under a strict **4-second timeout SLA** (automatically bypassing into the TA queue if >4s).
   - 60-second reflection timer with **Self-Resolved** and **Join Queue** actions; seat turns **Yellow (`Hinting`)** on the TA floor map.
3. **Spatial-Semantic Clustering (`ClusteringService`):**
   - Queued error logs are embedded via `gemini-embedding-2` (with `gemini-embedding-001` and deterministic local fallbacks) and stored in MySQL.
   - Nearby tickets satisfying **Manhattan Distance <= 2** and **Cosine Similarity >= 0.80** automatically merge into a single **Cluster** (Purple on the TA floor map).
4. **Real-Time Mobile TA Floor Map (`/lab-map` & `/lab-map/qr-codes`):**
   - Live 5x10 floor map synced via Laravel Reverb with 6 seat states: **Empty** (Grey), **Active PC** (Green), **Hinting** (Yellow), **Queued** (Red), **Clustered** (Purple), **Claimed** (Blue), plus dashed amber **ACC** badges for pending no-phone requests.
   - 3 concise session KPIs (`Active Queue`, `Avg Wait Time`, `Total Self-Resolved`), Priority Triage Queue, **Claim / On My Way**, **Mark Resolved**, and the **Lab PC Monitor Pairing Directory** (`/lab-map/qr-codes`) to launch `/pc/[code]` on each workstation.

## Planned Final Day Build Session Tasks (Phase 2)
- **Peer-Assist Flow:** Early-finisher tab for `Basic` tickets, two-way 4-digit PIN presence verification, and 1-question AI comprehension quiz (`peer_assists` & `mentoring_points` tables).
- **Coordinator Talent Tracker (`/talent-tracker`):** Wide-screen efficiency dashboard and verified TA recruitment leaderboard.
- **Usability & Load Hardening:** Multi-client LAN stress testing and offline PWA resilience pass.

## Local Setup & Run Instructions
### Prerequisites
- PHP 8.3+, Composer, MySQL 8+ (e.g. XAMPP on `127.0.0.1:3306`), Node.js 20+

### 1. Backend (Laravel 13 + Reverb)
```bash
cd backend
cp .env.example .env
# Configure DB_DATABASE=labqueue_mvp and optional GEMINI_API_KEY in backend/.env
composer install
php artisan key:generate
php artisan migrate:fresh --seed
php artisan reverb:start --host=0.0.0.0 --port=8081
php artisan serve --host=0.0.0.0 --port=8001
```

### 2. Frontend (Next.js 16)
```bash
cd frontend
npm install
npm run dev -- --port 3001
```

Or launch all local services together:
```bash
./start-dev.sh
```

### Local URLs & Demo Credentials
- **Lab PC Pairing (Student):** `http://localhost:3001/pc/B4`
- **Phone QR Check-In:** `http://localhost:3001/desk/B4`
- **Student Workspace:** `http://localhost:3001/workspace`
- **TA Console Login:** `http://localhost:3001/staff/login` (Seed credentials: `TA-01` / `labta2026`)
- **TA Floor Map:** `http://localhost:3001/lab-map`
- **Lab PC Monitor Pairing Directory:** `http://localhost:3001/lab-map/qr-codes`
- **Interactive UI/UX Prototype (Simulated Full 6-Stage Preview):** https://labqueue-preview.vercel.app

## Third-Party Resources & AI Assistance Disclosure
- **Product AI Integration:** Uses Google Gemini API (`gemini-3.5-flash-lite` for Socratic Hint generation and `gemini-embedding-2` with `gemini-embedding-001` fallback for semantic clustering vectors) plus deterministic local fallbacks when offline or exceeding the 4s SLA.
- **Open-Source Libraries:** Next.js, React, Tailwind CSS, shadcn/ui, Radix UI, Lucide Icons, Motion (`motion/react`), React Bits patterns, `qrcode.react`, Laravel, Laravel Reverb, and Pusher/Echo.
- **Development & Presentation Assistance:** AI coding assistants were used to accelerate UI scaffolding, boilerplate generation, and refactoring; local voice-cloning synthesis (OmniVoice) from the team leader's own recorded voice sample was used for clear English narration in the 2-minute showcase video. All architecture decisions, field observations, business logic, and end-to-end verification were reviewed and tested by Team AADC.

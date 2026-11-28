<!--
FORMATTING GUIDE FOR PDF EXPORT (STACK 2026 HANDBOOK)
- Paper: A4 | Margins: 2.5 cm all sides | Body Font: Times New Roman 12 pt | Line Spacing: 1.15
- Table Font: Times New Roman 10 pt (keeps all 8 tables crisp and prevents page overflow)
- Target Length: 9-10 content pages for Sections 1-6 (Cover, Section 7 References/AI Disclosure, and Signed Declaration of Originality are excluded from the 10-page limit)
- Append the signed Declaration of Originality from: https://s.id/DeclarationOfOriginalitySTACK2026
-->

# Cover Page *(Excluded from 10-Page Content Limit)*

**STACK 2026 by GDGoC ITB - Semifinal Proposal**

## LabQueue: Live Practicum Triage, AI-Guided Peer Debugging, and TA Talent Tracker

- **Selected Case:** Case 1: Smarter Campus and Learning
- **Team Name:** AADC
- **Team Members:**
  - Syahtri Diva (Leader, AI Engineer, Active Laboratory TA)
  - M. Arkian Wibowo (Backend Engineer)
  - Ikhsan Noor A (Frontend Engineer)
  - Bagas Maulana Novia A. (Product Designer)
- **Interactive UI/UX Prototype (Simulated 6-Stage Preview):** https://labqueue-preview.vercel.app
- **Semifinal MVP Source Repository (Full-Stack 4-Stage Build, Branch `feat/semifinal-mvp`):** https://github.com/IkhsanAmin/LabQueue *(private during semifinal prep; judge access available upon request)*

---

# 1. Project and Team Identity

**LabQueue** is a real-time web application that eliminates debugging queue bottlenecks in university programming practicums. It combines on-screen Lab PC QR desk pairing (with a 1-tap TA approval fallback for students without phones), a 60-second non-spoiler Socratic Hint AI filter, spatial-semantic error clustering on a live 5x10 floor map, and an anti-point-farming peer-debugging pipeline linked to teaching assistant (TA) recruitment.

### Table 1.1: Team AADC Roles and Contributions

| Member | Role | Concrete Responsibilities |
| :--- | :--- | :--- |
| **Syahtri Diva** | Leader, AI Engineer, & Active Lab TA | Conducted field observations across 3 weekly practicums (`C++`, `PHP/SQL`, `Linux`); designed the Gemini 2.5 Flash Socratic prompt (<4s SLA), `text-embedding-004` pipeline, and Phase 2 AI comprehension quiz. |
| **M. Arkian Wibowo** | Backend Engineer | Built the Laravel 13 REST API, MySQL schema (`lab_users`, `tickets`, `clusters`, `desk_checkin_requests`), deterministic Manhattan/Cosine clustering service, and Laravel Reverb WebSocket broadcasting. |
| **Ikhsan Noor A** | Frontend Engineer | Built the Next.js 16 (App Router) Student and TA portals, PWA manifest, Laravel Echo real-time client, 6-state 5x10 floor map, PC QR setup directory, and interactive Vercel prototype. |
| **Bagas Maulana Novia A.** | Product Designer | Designed the user journeys, separated Light Student Portal and Dark TA Console, 6-state/7-state floor map color grammar, and 5-second QR check-in plus no-phone TA approval UX. |

---

# 2. Problem and User Analysis

## 2.1 Problem Context and Supporting Evidence

Programming practicums in our Faculty of Computer Science run with **2-3 TAs per 50 students** seated across a 5x10 laboratory. From **October 26 to November 6, 2026**, our Team Leader (an active TA across three weekly labs covering **C++**, **PHP/SQL**, and **Linux**) logged desk wait times firsthand [1]. In early **November 2026**, we debriefed **4 fellow TAs** and **14 Information Systems undergraduates** [2]. Three failures stood out:

1. **15-25 Minute Second-Hour Wait Times:** During the second hour (implementation and code verification), students waited **15-25 minutes** on average for desk help [1].
2. **Repetitive Basic Triage:** Over **50% of desk calls** involved identical foundational errors across the three courses (see Table 2.1) [2]. Without spatial visibility, TAs repeatedly walked across aisles explaining the exact same fix one desk at a time.
3. **Unverified Work & Idle Early Finishers:** **11 of 14 students** reported running out of lab time before code verification [2], while early finishers sat idle with no structured way to help peers or earn TA recruitment evidence.

### Table 2.1: Summary of Observed Weekly Practicum Courses (Oct 26 - Nov 6, 2026)

| Course (Module) | Observed Lab Topics | Typical Class Load | Most Frequent Recurring Errors Observed [1][2] |
| :--- | :--- | :--- | :--- |
| **Operating Systems** (`Linux`) | File permissions (`chmod`/`chown`), Bash scripting, pipes & process control | 35-38 students, 2-3 TAs | `Permission denied` on `.sh` scripts (missing `chmod +x`), octal permission mistakes, Bash `if [ ... ]` spacing syntax. |
| **Data Structures** (`C++`) | Pointers, Singly & Doubly Linked Lists, Stack operations | 35-37 students, 2-3 TAs | `Segmentation fault` from NULL/dangling pointers (`head->next` on empty list, broken `prev/next` on delete, `pop()` without `isEmpty()`). |
| **Advanced DBMS** (`PHP/SQL`) | MySQLi/PDO CRUD, `INNER JOIN`, Stored Procedures & Triggers | 38-49 students, 2-3 TAs | Ambiguous `INNER JOIN` columns, `Undefined array key $_POST`, Trigger `ERROR 1064` (missing `DELIMITER $$`), PDO parameter mismatch (`HY093`), XAMPP `1045`. |

![Figure 1. Field observation and stakeholder debrief summary across three weekly 50-student programming practicums (Oct 26 - Nov 6, 2026).](./Figure1_Field_Observation_Summary.png)
*Figure 1. Field observation and stakeholder debrief summary across three weekly programming practicums (`Operating Systems`, `Data Structures`, `Advanced DBMS`), Oct 26 - Nov 6, 2026 [1][2].*

## 2.2 Target Users and Comparison with Existing Alternatives

### Table 2.2: Target Users and Needs

| User Group | Device & Network | Core Pain Points | LabQueue Value |
| :--- | :--- | :--- | :--- |
| **Students** (~50/class, 1st-2nd yr IS) | LAN-only Lab PC + Phone (5s check-in) | Long waits for minor bugs; running out of time before verification. | 5s QR desk bind; non-spoiler 60s hints; live queue transparency. |
| **Lab TAs** (2-3/class) | Mobile phone on lab aisles | Blind to room layout and duplicate bugs; wasted walking. | 5x10 live mobile map; auto-clustered nearby errors; pre-read logs. |
| **Lab Coordinators** (Phase 2) | Wide-screen desktop | Subjective TA recruitment; no wait-time telemetry. | Live efficiency KPIs and quiz-verified mentoring leaderboard. |

### Table 2.3: Comparison Against Existing Alternatives

| Solution | 5x10 Spatial Map | 60s Anti-Spoiler AI | Spatial-Semantic Clustering | Works on Offline LAN PCs | Verified Peer-Assist & TA Hiring |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raised Hands / WhatsApp** | No | No | No | Partial | No |
| **UC Berkeley OhQueue** [3] | No (linear list) | No | No | Requires internet | No |
| **ChatGPT / Claude** | No | No (spoils code) | No | Blocked by lab firewall | No |
| **LabQueue (Ours)** | **Yes (live 5x10)** | **Yes (<4s SLA)** | **Yes (Manhattan <= 2, Cosine >= 0.80)** | **Yes (LAN server proxy)** | **Yes (2-way PIN + quiz, Phase 2)** |

Tools like **UC Berkeley's OhQueue** [3] digitize queues into a linear list but lack spatial clustering and pre-queue Socratic filtering. Raw chatbots spoil solutions and are blocked on lab LANs. LabQueue solves both by running on the lab intranet and proxying controlled AI triage through one server.

---

# 3. Proposed Solution

## 3.1 Scope Discipline: Semifinal MVP vs. Final Day Build

Following STACK 2026 rules, we separate our **completed full-stack Semifinal MVP (4 Core Stages)** from **Phase 2 features** (modeled in our simulated interactive prototype and reserved for Final Day):

- **Completed in Semifinal MVP (`labqueue-mvp`):** On-Screen Lab PC QR Pairing (`/pc/[code]` + `/desk/[code]`), No-Phone Request + 1-Tap TA ACC, 60s Socratic Hint AI (<4s SLA fallback), Spatial-Semantic Clustering, and 6-State Mobile TA Floor Map + PC QR Directory.
- **Simulated in Prototype & Reserved for Final Day:** Early-Finisher Peer-Assist (2-way 4-digit PIN + hidden 1-question AI quiz) and Coordinator `/talent-tracker` (`mentoring_points` ledger).

## 3.2 End-to-End User Flow (Stages 1 to 6)

1. **Stage 1 - QR Pairing & No-Phone TA ACC *(Completed)*:** Lab PCs run normally without lockscreens. Opening `/pc/B4` shows a desk QR. Scanning via phone (`/desk/B4`, 5 seconds) binds `B4` (Row 2, Col 4) to the student's `NIM` in MySQL, auto-unlocks `/workspace` over WebSockets, and turns seat `B4` **Green (`Active PC`)** on the TA map. Students without phones tap **No Phone? Request TA Approval**, enter `NIM` + name, and wait for a TA's 1-tap **Approve (ACC)** on `/lab-map` (zero typing for TAs).
2. **Stage 2 & 3 - Error Log & 60s Socratic Hint *(Completed)*:** In `/workspace`, Desk `B4` is locked automatically. The student picks a module (`C++`, `PHP/SQL`, `Linux`), pastes the error log, and clicks **Get Hint / Ask Help**. `gemini-2.5-flash` (<4s timeout) returns **1 logical guiding question** without code spoilers, a 60s countdown ring, **Self-Resolved**, and **Join Queue** (unlocks at `00:00`). Seat `B4` turns **Yellow (`Hinting`)**. If Gemini exceeds 4s, the ticket bypasses the timer straight into the TA queue.
3. **Stage 4 - Spatial-Semantic Clustering & 6-State TA Map *(Completed)*:** Queued logs are embedded via `text-embedding-004`. Nearby tickets with **Manhattan Distance `<= 2`** and **Cosine Similarity `>= 0.80`** merge into **Cluster #1** (e.g., `B4, B5, C4`, **Purple**) pinned above single **Red (`Queued`)** tickets on `/lab-map`. TAs tap the cluster, inspect shared logs and hints, tap **Claim / On My Way** (**Blue**; updates all student PCs live), explain once to all three students, and tap **Mark Resolved** (seats return to **Green**).

> **[INSERT FIGURES 2 & 3 SIDE-BY-SIDE - Height: 6.5 cm]:**
> - *Left (Figure 2):* Real `labqueue-mvp` screenshots of `/pc/B4` (QR + No-Phone Request) and `/lab-map` (6-state 5x10 grid + 1-Tap ACC).
> - *Right (Figure 3):* Real `/workspace` (60s Socratic Hint ring) and `/lab-map` Radix Sheet inspecting `Cluster #1`.
> *Caption:* `Figures 2-3. Completed Semifinal MVP showing real-time QR/No-Phone pairing, 60s Socratic Hint, and clustered TA triage.`

4. **Stage 5B - Anti-Point-Farming Peer-Assist *(Prototype Ready; Final Day Task 1)*:** Early finishers open the **Peer-Assist** tab to claim queued `Basic` tickets (`+10 Pts`), turning the helpee's seat **Cyan** on `/lab-map`. After in-person help, both exchange **2-way 4-digit PINs**. Once matched, `gemini-2.5-flash` displays 1 tailored multiple-choice quiz on the helpee's PC while **hiding the question and answer key from the helper**. Points credit only on a pass; wrong answers hold points for re-explanation/retry or return to TA queue.
5. **Stage 6 - Coordinator Talent Tracker *(Prototype Ready; Final Day Task 2)*:** `/talent-tracker` displays live efficiency KPIs (actual wait time vs. 15-25m baseline, self-resolved %, peer-assist %) and a quiz-verified **TA Talent Leaderboard** with per-module mastery (`C++`, `PHP/SQL`, `Linux`).

> **[INSERT FIGURE 4 - Height: 6 cm]:** Screenshot from `https://labqueue-preview.vercel.app` showing the dual-screen Peer-Assist flow and `/talent-tracker`.
> *Caption:* `Figure 4. Simulated Phase 2 interactive prototype (labqueue-preview.vercel.app) scheduled for Final Day implementation.`

---

# 4. Technical Design

## 4.1 Four-Device Intranet Architecture

Campus lab PCs are restricted to a LAN whitelist (blocking Google and ChatGPT). All 50 Lab PCs communicate over LAN with **one local Laravel server**, which is the sole host holding outbound Gemini API access. Student phones use cellular/campus Wi-Fi only for the 5-second QR check-in.

```mermaid
flowchart LR
    Phone["Student Phone (5s QR)"] -->|HTTPS /desk/code| API["Laravel 13 API (LAN Host)"]
    PC["50 Lab PCs (LAN PWA)"] -->|HTTP /pc & /workspace| API
    TA["TA Phones (/lab-map)"] -->|HTTP & WSS| API
    Koor["Coordinator PC (Phase 2)"] -->|HTTP & WSS| API
    API --> DB[("MySQL 8")]
    API --> Reverb["Laravel Reverb (WSS)"]
    Reverb -->|".lab.updated"| PC
    Reverb -->|".lab.updated"| TA
    API -->|"gemini-2.5-flash (<4s) & text-embedding-004"| Gemini["Gemini API"]
```

### Table 4.1: Technology Stack

| Layer | Technology | Role & Justification |
| :--- | :--- | :--- |
| **Frontend** | Next.js 16, TypeScript, Tailwind v4, shadcn/ui, React Bits, `qrcode.react`, PWA | Strict route separation (Student vs. Staff), installable desktop PWA on Lab PCs, responsive mobile TA triage. |
| **Backend** | Laravel 13 (PHP 8.2+), `ResolveLabToken` middleware | Role-scoped API tokens (`student` vs. `ta`), strict `Http::timeout(3.8)` SLA control, Eloquent ORM. |
| **Real-Time** | Laravel Reverb + `laravel-echo` + `pusher-js` | Self-hosted LAN WebSockets (zero SaaS fee); lightweight broadcast triggers keep payloads well under 10 KB. |
| **Database & AI** | MySQL 8 + Gemini API (`gemini-2.5-flash`, `text-embedding-004`) | Stores relational sessions, JSON embeddings, and check-in requests; deterministic local fallback if offline. |

## 4.2 Deterministic Clustering Formula & Database Schema

`ClusteringService.php` runs deterministic BFS clustering in PHP (fast, predictable, zero LLM hallucination). Two queued tickets $t_1$ at $(r_1, c_1)$ and $t_2$ at $(r_2, c_2)$ with embedding vectors $\mathbf{v}_1, \mathbf{v}_2$ merge if and only if:

$$|r_1 - r_2| + |c_1 - c_2| \le 2 \quad \text{and} \quad \frac{\mathbf{v}_1 \cdot \mathbf{v}_2}{\|\mathbf{v}_1\| \|\mathbf{v}_2\|} \ge 0.80$$

```mermaid
erDiagram
    lab_users ||--o{ tickets : submits
    lab_users ||--o{ clusters : claims
    clusters ||--o{ tickets : groups
    lab_users ||--o{ desk_checkin_requests : approves
    lab_users { bigint id PK; string identifier UK; string role; string desk_code; string api_token UK }
    desk_checkin_requests { bigint id PK; string desk_code; string student_nim; string status; bigint approved_by_id FK }
    tickets { bigint id PK; bigint student_id FK; string desk_code; string module; string status; json embedding; bigint cluster_id FK }
    clusters { bigint id PK; string label; string module; decimal avg_similarity; string status; bigint claimed_by_id FK }
```

- **Semifinal Tables (Migrated):** `lab_users`, `desk_checkin_requests`, `tickets`, `clusters`.
- **Phase 2 Tables (Final Day):** `peer_assists` (2-way PINs, quiz state) and `mentoring_points` (unique `peer_assist_id` ledger for `+10` verified points).
- **Security & Data Privacy:** Separate token keys (`labqueue_student_token` vs. `labqueue_staff_token`); only `NIM`, name, desk coordinates, and error logs are stored; seeded demos use synthetic IDs (`24.12.xxx`); API keys stay excluded in `backend/.env`.

---

# 5. Development Plan

## 5.1 Honest Progress Matrix (Completed vs. Planned)

| Feature | Prototype (`labqueue-preview.vercel.app`) | Full-Stack MVP (`labqueue-mvp`) | Status |
| :--- | :--- | :--- | :--- |
| QR Desk Pairing (`/pc/[code]` + `/desk/[code]`) | Simulated | **Completed** (MySQL + Reverb auto-unlock) | **Done** |
| No-Phone Request + 1-Tap TA ACC | Simulated | **Completed** (`desk_checkin_requests`) | **Done** |
| 60s Socratic Hint + Strict 4s Fallback | Simulated | **Completed** (`gemini-2.5-flash` + fallback) | **Done** |
| Spatial-Semantic Clustering (Manhattan/Cosine) | Simulated | **Completed** (`text-embedding-004` + MySQL) | **Done** |
| 6-State Mobile TA Map + PC QR Setup Directory | Simulated | **Completed** (Reverb 5x10 + Radix Sheet) | **Done** |
| Peer-Assist (2-Way PIN + Hidden AI Quiz) | Simulated dual-screen | **Planned for Final Day** | **Phase 2** |
| Coordinator Talent Tracker (`/talent-tracker`) | Simulated leaderboard | **Planned for Final Day** | **Phase 2** |

## 5.2 Project Milestones

| Phase | Period | Milestone | Key Deliverables | Owner(s) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M1: Discovery** | Oct 26 - Nov 6, 2026 | Field Observation & Debriefs | 2-week wait logs across 3 weekly labs (`C++`, `PHP/SQL`, `Linux`); debriefs with 4 TAs & 14 students; OhQueue benchmark. | Syahtri Diva, Bagas Maulana Novia A. | **Completed** |
| **M2: Prototype** | Week 1 (Semifinal Prep) | Architecture & Interactive Preview | MySQL schema, 4-device LAN design, Student/TA UI system, and live 6-stage prototype on Vercel. | Bagas Maulana Novia A., Ikhsan Noor A | **Completed** |
| **M3: Core MVP** | Week 2 (Semifinal Prep) | Working 4-Stage Full-Stack MVP | Laravel 13 API + Reverb, Gemini <4s SLA, clustering engine, `/pc/[code]` pairing, No-Phone 1-Tap ACC, 6-state `/lab-map`. | M. Arkian Wibowo, Ikhsan Noor A, Syahtri Diva | **Completed** |
| **M4: Field Pilot** | Post-Semifinal (Pre-Final) | 20-Student Controlled Lab Trial | 90-min classroom test (20 students, 2 TAs) measuring real wait times (<7m target) and 60s self-resolution rate. | All 4 Members (Led by Syahtri Diva) | **Planned** |
| **M5: Final Day** | Final Day Build Session | Phase 2 Integration & Hardening | Live `Peer-Assist`, live `/talent-tracker` (`mentoring_points`), and 20+ client concurrency QA. | All 4 Members (Table 5.3) | **Planned** |

## 5.3 Substantive Tasks Reserved for Final Day Build Session

| ID | Task | Technical Scope | Owner(s) | Done Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **FD-1** | **Peer-Assist Backend & AI Quiz** | Migrate `peer_assists` & `mentoring_points`; build `PeerAssistController` (2-way PIN verify, strip quiz/answer from helper API) + Gemini 1-question quiz generator. | Syahtri Diva, M. Arkian Wibowo | Claim -> 2-way PIN -> quiz pass (`+10` pts) & quiz fail (`Points Held` + retry/return) verified in MySQL. |
| **FD-2** | **Peer-Assist UI & Talent Tracker** | Add live **Peer-Assist** tab in `/workspace`, 7th **Cyan** state on `/lab-map`, and `/talent-tracker` dashboard synced via Reverb. | Ikhsan Noor A, Bagas Maulana Novia A. | Seat turns Cyan on claim, Green on pass, and mentor points update live on `/talent-tracker`. |
| **FD-3** | **Concurrency & Usability QA** | 20+ concurrent Reverb client test, mobile touch audit, and Final Day README changelog. | All 4 Members | Zero WebSocket drops; `npm run build` and API smoke tests pass cleanly. |

---

# 6. Validation and Impact

## 6.1 Semifinal Technical Verification (Completed)

| Check | Method | Verified Result |
| :--- | :--- | :--- |
| **No-Phone Request -> TA ACC -> PC Unlock** | Live API sequence (`manual-checkin-request` -> `approve` -> `pc/B4/status`) | `201` -> `200` -> Desk `B4` turned `active` (Green) and `/pc/B4/status` returned `bound` + session token. |
| **Strict 4s Gemini SLA Fallback** | `GeminiService` with `Http::timeout(3.8)` & timeout toggle | Returns `timed_out: true` and bypasses hint timer directly into TA queue. |
| **Spatial-Semantic Clustering** | `B4, B5, C4` (MySQL 1045) vs. `E9` (Linux `chmod`) | `B4, B5, C4` merged into `Cluster #1`; `E9` stayed separate. |
| **Frontend Build & PWA** | `npm run lint`, `npm run build`, `curl` `/pc/B4` & `/manifest.webmanifest` | 0 lint/TS errors, 9 routes built, `HTTP/1.1 200 OK`. |

> **[INSERT FIGURE 5 - Height: 5.5 cm]:** Composite screenshot of `npm run build` (0 errors), end-to-end API smoke test output, and MySQL tables (`lab_users`, `tickets`, `clusters`, `desk_checkin_requests`).
> *Caption:* `Figure 5. Semifinal MVP end-to-end verification across Laravel 13, MySQL, and Next.js 16.`

## 6.2 Post-Semifinal Pilot Plan (20-Student Trial) & Risks

*Honesty Note: The 20-student live classroom pilot has not yet been run; it is scheduled after advancing from the Semifinal stage.*

- **Pilot Protocol & Targets:** 90-minute session with 20 IS undergraduates and 2 TAs (`C++`, `PHP/SQL`, `Linux`). Targets: reduce average wait time from **15-25 min** to **< 7 min**, deflect **25-30%** of tickets via 60s Socratic Hints, and resolve **>= 30% of `Basic` tickets** via Peer-Assist (Phase 2).

### Table 6.2: Operational Risks, Mitigations, and Sustainability

| Risk | Mitigation |
| :--- | :--- |
| **Student forgets phone / dead battery** | **No-Phone Request + 1-Tap TA ACC** implemented on `/pc/[code]` and `/lab-map` without breaking QR-first adoption. |
| **Gemini API latency or internet drop** | Strict **<4s timeout bypass** into TA queue plus deterministic local embeddings so clustering continues offline. |
| **Peer-Assist point farming (Phase 2)** | Two-way physical desk PINs + server-hidden 1-question AI quiz; points credit only when helpee passes. |
| **Campus deployment cost (Sustainability)** | Runs on existing campus PHP/MySQL servers with self-hosted Reverb; lightweight text prompts fit low-cost academic API quotas. |

---

# 7. References, AI Disclosure, and Declaration *(Excluded from 10-Page Content Limit)*

## 7.1 References
1. **Firsthand Laboratory Floor Notes (Oct 26 - Nov 6, 2026):** Wait-time observations recorded by Team Leader Syahtri Diva across three weekly programming practicums (`C++`, `PHP/SQL`, `Linux`, ~50 students/session) at our Faculty of Computer Science.
2. **Post-Class Stakeholder Debriefs (Early Nov 2026):** Debriefs with 4 laboratory TAs and 14 Information Systems undergraduates regarding queue delays, repetitive basic errors, and unverified submissions.
3. **UC Berkeley CS61A OhQueue:** Open-source office-hours queue (`https://github.com/Cal-CS-61A-Staff/oh-queue`), referenced as a linear-queue baseline before designing LabQueue's spatial-semantic clustering and TA recruitment pipeline.

## 7.2 Third-Party Resources and Material AI Assistance Disclosure (STACK 2026 Rule #4)
- **In-Product AI:** Google Gemini API (`gemini-2.5-flash` for Socratic Hints and planned Phase 2 quizzes; `text-embedding-004` for semantic vectors) with deterministic local fallbacks.
- **Open-Source Stack:** Next.js 16, React, TypeScript, Tailwind CSS v4, shadcn/ui, Radix UI, Lucide Icons, Motion (`motion/react`), React Bits patterns, `qrcode.react`, Laravel 13, Laravel Reverb, Laravel Echo, and Pusher JS.
- **AI Development Assistance:** AI coding assistants (Google Antigravity / Gemini) were used to accelerate UI scaffolding, boilerplate setup, debugging, and copy-editing. All field research, architectural decisions, database design, and end-to-end testing were directed and verified by Team AADC.

## 7.3 Appendix: Signed Declaration of Originality
*(Attach the signed official STACK 2026 Declaration of Originality from `https://s.id/DeclarationOfOriginalitySTACK2026` as the final appendix pages.)*

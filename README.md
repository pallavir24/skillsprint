# SkillSprint — Gamified Micro-Learning Platform

**Future Makers Hub (FMH) | Technical Team Mini-Project (2026–27)**  
**Submitted to:** Prathapa V, Founder — Future Makers Hub  
**Submitted by:** Technical Team  
**Live Deployment:** [https://skillsprint-five-tan.vercel.app/](https://skillsprint-five-tan.vercel.app/)  
**Repository:** [https://github.com/pallavir24/skillsprint](https://github.com/pallavir24/skillsprint)

---

## 01. Overview
**SkillSprint** is an interactive, browser-based gamified micro-learning web application designed to help students master and revise technical concepts through short, active-recall game rounds rather than passive reading. Players set their display name, choose one of four technical subjects (**Python**, **Data Science**, **Web Development**, or **SQL/Logic**), compete against a 60-second countdown timer across three distinct game modes, earn Experience Points (XP), build streak multipliers, unlock achievement badges, and compete on a live global leaderboard.

---

## 02. Core Features & Game Modes
- **Concept Sprint (`sprint`):** Timed 4-option rapid-fire conceptual challenges with speed bonuses.
- **Spot-the-Bug (`bug`):** Code-detective challenges where players identify the faulty line or logic flaw in a snippet.
- **Logic Sequence Builder (`sequence`):** Interactive ordering puzzles where players arrange scrambled workflow or algorithm steps into the correct execution sequence.
- **Dynamic Scoring & Streaks:**
  - Base score: `+100 XP` per correct answer
  - Speed bonus: `+5 XP` per second remaining
  - Streak multipliers: `1.5x` at 3 consecutive correct answers, `2.0x` at 5+ consecutive correct answers
- **Instant "Why?" Feedback:** Displays concise technical explanations immediately after every question to reinforce learning.
- **Player Profiles, Mastery & Live Leaderboard:** Custom player display names synced to Supabase, post-game accuracy breakdown by subtopic, weakest-area detection, badge unlocks, and live leaderboard rankings with automatic `LocalStorage` fallback for offline resilience.

---

## 03. Tech Stack
- **Frontend:** React, Vite, Tailwind CSS
- **Core Game Engine:** Modular JavaScript (`src/engine/schema.js` & `src/engine/gameEngine.js`)
- **Content Layer:** Structured JSON Challenge Bank (`src/data/questions.json` — 36 validated challenges: 9 per subject, 3 per mode)
- **Backend & Persistence:** Supabase (PostgreSQL `players`, `game_sessions`, and `leaderboard` view) with automatic `LocalStorage` offline fallback
- **Collaboration & Hosting:** GitHub (Feature Branch Workflow + Pull Requests) & Vercel (Continuous Deployment)

---

## 04. Project Structure
```text
skillsprint/
├── public/
├── src/
│   ├── engine/                     # Pallavi R — Core Architecture & Game Logic
│   │   ├── schema.js               # Question data contract & schema validator
│   │   └── gameEngine.js           # Session state, XP/streak math & mastery analyzer
│   ├── data/                       # Aryan — Curated Challenge Content
│   │   └── questions.json          # Validated challenge bank (36 challenges across 4 subjects)
│   ├── lib/                        # Vamshi — Supabase Client Configuration
│   │   └── supabase.js             # Supabase client initialization
│   ├── services/                   # Vamshi & Pallavi R — Backend & State Persistence
│   │   ├── playerService.js        # Player creation, display name updates & LocalStorage sync
│   │   ├── sessionService.js       # Round session persistence & offline queue sync
│   │   ├── leaderboardService.js   # Live Supabase leaderboard queries & fallback
│   │   └── quizHistoryService.js   # Local recent quiz history tracking
│   ├── components/
│   │   ├── arena/                  # Hema Pushpa — Gameplay Arena UI
│   │   │   └── GameArena.jsx       # Countdown timer, challenge cards, session sync & feedback modal
│   │   ├── dashboard/              # Vignesh — Home & Mastery Dashboard UI
│   │   │   ├── HomeView.jsx        # Landing screen, subject/mode selector & recent attempts
│   │   │   └── MasteryView.jsx     # Post-game XP report, badges & weak subtopic analysis
│   │   └── leaderboard/            # Vignesh & Pallavi R — Live Leaderboard UI
│   │       └── LeaderboardView.jsx # Global rankings, podium, accuracy stats & display name editor
│   ├── App.jsx                     # Main Application Flow, Player Setup & Module Integration
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── README.md
```

---

## 05. Getting Started (Local Setup)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/pallavir24/skillsprint.git
   cd skillsprint
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
Create a .env file in the root directory and add your Supabase credentials (optional—the app automatically falls back to LocalStorage if omitted):

   ```
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open the local URL displayed in the terminal (typically `http://localhost:5173`).

---

## 06. Team Git Workflow
All contributors develop on isolated feature branches created from `develop` and raise Pull Requests for review before merging into `main`.

1. **Switch to `develop` and pull the latest starter code:**
   ```bash
   git checkout develop
   git pull origin develop
   ```

2. **Create and switch to your assigned feature branch:**
   ```bash
   git checkout -b feature/<your-branch-name>
   ```

3. **Commit and push your changes, then open a Pull Request into `develop` on GitHub:**
   ```bash
   git add .
   git commit -m "feat: describe your update"
   git push -u origin feature/<your-branch-name>
   ```

---

## 07. Team Roles & Responsibilities

| Member | Role | Assigned Branch | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Pallavi R** *(Team Lead)* | Architecture, Core Game Engine & Integration | `feature/core-engine` | `schema.js`, `gameEngine.js`, `App.jsx` integration, Supabase session/name wiring, PR reviews & Vercel deployment |
| **Hema Pushpa** | Frontend – Game Arena & Interactive UI | `feature/game-ui` | `GameArena.jsx` (countdown timer, sprint/bug/sequence cards & instant feedback modal) |
| **Vignesh** | Frontend – Dashboard, XP & Leaderboard UI | `feature/dashboard-ui` | `HomeView.jsx`, `MasteryView.jsx` & `LeaderboardView.jsx` (topic/mode selector, XP bars, badges & leaderboard UI) |
| **Vamshi** | Backend & Score Persistence | `feature/backend-db` | Supabase schema (`players`, `game_sessions`, `leaderboard`) and persistence services with `LocalStorage` fallback |
| **Aryan** | Curriculum & Challenge Content | `feature/content-data` | `questions.json` (36 validated challenges with explanations across Python, Data Science, Web Dev & SQL) |
| **Sai Supriya** | QA Testing, Documentation & Presentation | `feature/qa-docs` | End-to-end testing, screenshots/evidence, Mini-Project Report (PDF) & demo presentation |

---

## 08. Acknowledgement
Developed by the **Technical Team** for **Future Makers Hub (FMH) – Founding Cohort 2026–27** under the guidance of **Prathapa V, Founder**.

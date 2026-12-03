# SkillSprint — Gamified Micro-Learning Platform

**Future Makers Hub (FMH) | Technical Team Mini-Project (2026–27)**  
**Submitted to:** Prathapa V, Founder — Future Makers Hub  
**Submitted by:** Pallavi R, Technical Team Lead  
**Target Submission & Demo Deadline:** 5 December 2026

---

## 01. Overview
**SkillSprint** is an interactive, browser-based gamified micro-learning web application designed to help students master and revise technical concepts through short, active-recall game challenges rather than passive reading. Players choose a subject track, compete against a countdown timer across three distinct game modes, earn Experience Points (XP), build streak multipliers, unlock achievement badges, and review weak subtopics on a live leaderboard.

---

## 02. Core Features & Game Modes
* **Concept Sprint (`sprint`):** Timed 4-option rapid-fire conceptual challenges with speed bonuses.
* **Spot-the-Bug (`bug`):** Code-detective challenges where players identify the faulty line or logic flaw in a snippet.
* **Logic Builder (`sequence`):** Interactive ordering puzzles where players arrange scrambled workflow or algorithm steps into the correct execution sequence.
* **Dynamic Scoring & Streaks:**
  * Base score: `+100 XP` per correct answer
  * Speed bonus: `+5 XP` per second remaining
  * Streak multipliers: `1.5x` at 3 consecutive correct answers, `2x` at 5 consecutive correct answers
* **Instant "Why?" Feedback:** Displays concise explanations immediately after every question to reinforce learning.
* **Post-Game Mastery & Leaderboard:** Accuracy breakdown by subtopic, weakest-area detection, badge unlocks, and live leaderboard rankings (with automatic `LocalStorage` fallback for offline resilience).

---

## 03. Tech Stack
* **Frontend:** React, Vite, Tailwind CSS
* **Core Game Engine:** Modular JavaScript (`src/engine/schema.js` & `src/engine/gameEngine.js`)
* **Content Layer:** Structured JSON Challenge Banks (`src/data/questions.json`)
* **Backend / Persistence:** Supabase (PostgreSQL) with `LocalStorage` offline fallback
* **Collaboration & Hosting:** GitHub (Feature Branch Workflow + Pull Requests) & Netlify

---

## 04. Project Structure
```text
skillsprint/
├── public/
├── src/
│   ├── engine/                  # Pallavi R — Core Architecture & Game Logic
│   │   ├── schema.js            # Question data contract & schema validator
│   │   └── gameEngine.js        # Session state, XP/streak math & mastery analyzer
│   ├── data/                    # Aryan — Curated Challenge Content
│   │   └── questions.json       # Multi-topic question & puzzle bank (Python, DS, Web Dev, SQL)
│   ├── components/
│   │   ├── arena/               # Hema Pushpa — Gameplay Arena UI
│   │   │   └── GameArena.jsx    # Timer, interactive challenge cards & instant feedback modal
│   │   └── dashboard/           # Vignesh — Home & Mastery Dashboard UI
│   │       ├── HomeView.jsx     # Landing screen, player nickname & topic/mode selector
│   │       └── MasteryView.jsx  # Post-game XP report, badges, weak subtopic & leaderboard
│   ├── services/                # Vamshi — Backend & State Persistence
│   │   └── leaderboard.js       # Supabase read/write + LocalStorage fallback
│   ├── App.jsx                  # Main Application Integration (Home -> Arena -> Mastery)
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

3. **Start the local development server:**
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
| **Pallavi R** *(Team Lead)* | Architecture, Core Game Engine & Integration | `feature/core-engine` | `schema.js`, `gameEngine.js`, `App.jsx` integration, PR reviews, progress tracking & final demo coordination |
| **Hema Pushpa** | Frontend — Game Arena & Interactive UI | `feature/game-ui` | `GameArena.jsx` (countdown timer, sprint/bug/sequence cards & instant feedback modal) |
| **Vignesh** | Frontend — Dashboard, XP & Leaderboard UI | `feature/dashboard-ui` | `HomeView.jsx` & `MasteryView.jsx` (topic/mode selector, XP bars, badges & leaderboard UI) |
| **Vamshi** | Backend & Score Persistence | `feature/backend-db` | `leaderboard.js` (Supabase database read/write with `LocalStorage` fallback) |
| **Aryan** | Curriculum & Challenge Content | `feature/content-data` | `questions.json` (30–40 validated challenges with explanations across Python, Data Science, Web Dev & SQL) |
| **Sai Supriya** | QA Testing, Documentation & Presentation | `feature/qa-docs` | End-to-end testing, screenshots/evidence, Mini-Project Report (PDF) & demo presentation |

---

## 08. Acknowledgement
Developed by the **Technical Team** for **Future Makers Hub (FMH) — Founding Cohort 2026–27** under the guidance of **Prathapa V, Founder**.

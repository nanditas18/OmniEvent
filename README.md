# OmniEvent 🚀
> Real-Time Event & Hackathon Management Web Application

OmniEvent is a unified, real-time web platform designed to streamline operations for large-scale tech summits, conferences, and hackathons. Built for the **AbhiyantriX** event in collaboration with **Hack2Skill**.

---

## 📌 Chosen Vertical
**Event Operations & Hackathon Management Systems**

Organizing tech events often suffers from fragmented workflows: tracking attendee check-ins on static spreadsheets, manually forming balanced teams, gathering judge scores, and broadcasting updates across disconnected communication channels. OmniEvent unifies these tasks into a single real-time dashboard.

---

## 🧠 Approach & Logic

OmniEvent uses an event-driven, full-stack architecture to handle high concurrency and provide real-time updates to organizers, judges, and participants.

* **Event-Driven Communication:** WebSocket integration (Socket.io) delivers instant state synchronization across clients without manual page refreshes.
* **Intelligent Skill Matching:** Instead of random or manual team assignments, an AI engine analyzes attendee skill profiles to assemble balanced cross-functional teams.
* **Dynamic Scoring & Ranking:** Judge scoring triggers recalculations of team averages and updates live leaderboards across all connected clients.
* **Single-Serve Web Architecture:** Express serves the compiled frontend static build (`client/dist`) and falls back to client-side routing, enabling simple full-stack deployment on platforms like Render.

---

## 🛠️ How the Solution Works

### 1. Attendee Check-Ins & Real-Time Analytics
* Organizers track participant check-ins live.
* Toggle switches send immediate updates over WebSockets to sync overall KPI metrics (Total Attendees, Check-In Rate, Assigned Teams).

### 2. AI-Powered Team Matchmaking (Gemini AI)
* Unassigned, checked-in participants are passed to the Gemini AI endpoint (`gemini-2.5-flash`).
* The AI evaluates skill profiles (Frontend, Backend, UI/UX, AI/ML, Cloud) and outputs balanced 4-person team recommendations with custom team names and skill rationales.

### 3. Live Judging & Dynamic Leaderboards
* Judges input scores across multiple evaluation criteria (Innovation, Technical Execution, Presentation).
* The backend recalculates average scores dynamically, re-ranks the teams, and broadcasts updated standings to the live leaderboard.

### 4. Smart Broadcasting & Feedback Synthesis
* **Announcement Polishing:** AI cleans up rough organizer notes into clear broadcast messages.
* **Feedback Reports:** Raw judge comments and scores are synthesized by AI into constructive team summary reports highlighting key strengths and areas for growth.

---

## ⚙️ Tech Stack

* **Frontend:** React, TypeScript, Tailwind CSS, Vite
* **Backend:** Node.js, Express, TypeScript, Socket.io
* **Database & ORM:** PostgreSQL / SQLite, Prisma ORM
* **AI Engine:** Google Gemini AI API (`@google/genai`)

---

## 📋 Assumptions Made

1. **Attendee Data Input:** Attendees are either registered individually or pre-formed as teams with provided skill tags (JSON format).
2. **AI API Key Availability:** The application assumes a valid `GEMINI_API_KEY` is provided via environment variables or passed in the UI request payload for AI features.
3. **Role-Based Workflows:** Organizers, judges, and attendees access features through a unified interface designed for single-event or multi-event management.
4. **Deployment Environment:** Client static assets build into `client/dist/` and are served by the backend root server on deployment hosts like Render.

---

## 🚀 Getting Started Locally

### Prerequisites
* Node.js (v18+)
* npm

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/nanditas18/OmniEvent.git](https://github.com/nanditas18/OmniEvent.git)
   cd OmniEvent

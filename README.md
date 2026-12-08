# 🤖 Shelema Smart Bot

An enterprise-grade, AI-powered, multilingual Telegram bot and React administrator command center built with Node.js, Express 5, Telegraf 4, MongoDB Atlas, and React 19 + Tailwind CSS v4.

---

## 🌟 Overview

**Shelema Smart Bot** unifies Telegram subscriber engagement, Ethiopian university Computer Science education, live 2026/27 football match tracking, dynamic survey collection, channel broadcasting, and AI tutoring in one cohesive full-stack platform.

### Supported Languages
1. **Afaan Oromo** (`om`) — 🌳
2. **Amharic** (`am`) — 🇪🇹
3. **English** (`en`) — 🇬🇧

---

## 🧩 Core Platform Modules

### 1. User Management & Authentication Gate (`Mod 1`)
- Mandatory login/registration gate for subscribers (`/start`, `/login`, `/register`, `/logout`) backed by MongoDB `Session` records and bcrypt-hashed credentials.
- Uninterrupted administrator dual-role access (Admin Control Panel + Student CS Center).
- React Dashboard user directory with search, role filtering (`user`, `moderator`, `admin`), live role updates, block/unblock controls, and direct user provisioning (`POST /api/admin/users`).

### 2. Direct Messaging & Support Desk (`Mod 2`)
- **User-to-Admin Messaging:** Subscribers send inquiries via `/support <message>`, `/dm`, or `/message`.
- **Admin Inbox:** Interactive React inbox with status filters (`open`, `in_progress`, `resolved`, `closed`), unread counters, and bi-directional live replies to Telegram.

### 3. Channel Management & Broadcast Engine (`Mod 3`)
- Manage official Telegram channels and community groups (`@ijoolleeortodoksii`, `@onlineharamay`, `@Ethiopian_CS_Exit_Exam`, or custom channels).
- Rich Markdown post composer with inline URL button builder, live Telegram message preview, draft saving, and instant broadcast delivery to channels or segmented subscribers.

### 4. Dynamic Form Builder & Survey Center (`Mod 4`)
- Visual form builder supporting `text`, `textarea`, `number`, `select`, `radio`, and `checkbox` fields with question reordering and live Telegram preview.
- Sequential conversational wizards inside Telegram with single-tap inline choice buttons.
- Searchable submission inspector and UTF-8 BOM CSV export (`GET /api/forms/:id/export-csv`).

### 5. AI Assistant Studio & Grounded CS Tutor (`Mod 5`)
- Powered by **Google Gemini 3.5 Flash** (with resilient model fallback chain).
- **Grounded Tutoring:** Answers Computer Science questions using verified university course outlines and lecture notes stored in MongoDB Atlas with strict provenance labeling.
- **Multilingual Content Drafter:** Drafts announcements, study tips, and matchday updates in English, Afaan Oromo, and Amharic with one-click handoff to the Channel Broadcast Composer.

### 6. Football Center — 2026/27 Season (`Mod 6`)
- Live scores, standings, fixtures, and top goalscorers for **English Premier League (EPL)**, **UEFA Champions League (UCL)**, and **Ethiopian Premier League**.
- Automated background match alert poller (`node-cron`) with L1 memory + MongoDB TTL caching (`FootballCache`) and USA Eastern Time (`America/New_York`) formatting.

### 7. Ethiopian University CS Education Center (`CS Education Hub`)
- **University Flow:** University → Program → Academic Year → Semester → Course → Learning Resources (`AAU`, `AASTU`, `ASTU`, `HU`, `UoG`, `AMBO`, `WRU`).
- **Resource & Media Management:** Supports PDF, DOC/DOCX, PPT/PPTX, TXT, and Video Tutorials via both the Web Dashboard and Telegram Admin Hub (`/csadmin`, `/addcourse`, `/addvideo`, `/uploaddoc`, `/addexam`, or direct file/video upload).
- **Exam & Practice Center:** Protected answer keys stripped prior to submission; instant grading, explanations, and student progress tracking.

### 8. Social Media, Portfolio & System Configuration (`Mod 8` & `Settings`)
- Dynamic social & portfolio link management synchronized with Telegram `/channels` and `/social` commands.
- Persistent global system configuration (`SystemSetting`) for default bot language, AI provider, football cache TTL, maintenance flag, and one-click Telegram webhook synchronization.

---

## 🏗️ Technology Stack

- **Backend:** Node.js, Express 5, Telegraf 4, Multer, `@google/generative-ai`, `node-cron`, `bcryptjs`, `jsonwebtoken`
- **Database:** MongoDB Atlas & Mongoose (`shelema_smart_bot`)
- **Frontend Dashboard:** React 19, Vite 8, Tailwind CSS v4, Lucide Icons, Axios
- **Security:** Telegram HMAC-SHA256 verification, JWT Bearer RBAC (`user`, `moderator`, `admin`), and Auth Gate middleware

---

## 📡 Key API Endpoints

| Area | Endpoints |
| :--- | :--- |
| **Health & Bot** | `GET /api/health`, `GET /telegram-webhook`, `POST /telegram-webhook`, `POST /api/bot/sync-webhook` |
| **Auth & Users** | `POST /api/auth/admin-login`, `POST /api/auth/telegram-login`, `GET /api/auth/me`, `GET /api/auth/users`, `POST /api/admin/users`, `PUT /api/admin/users/:id/role`, `PUT /api/admin/users/:id/status` |
| **Messaging** | `GET /api/messages/inbox`, `GET /api/messages/conversations/:id`, `POST /api/messages/conversations/:id/reply`, `PATCH /api/messages/conversations/:id/status` |
| **Channels** | `GET/POST /api/channels`, `PUT/DELETE /api/channels/:id`, `GET /api/channels/broadcasts`, `POST /api/channels/broadcast`, `POST /api/channels/broadcasts/:id/send` |
| **Dynamic Forms** | `GET/POST /api/forms`, `PUT/PATCH/DELETE /api/forms/:id`, `POST /api/forms/:id/submit`, `GET /api/forms/:id/submissions`, `GET /api/forms/:id/export-csv` |
| **AI & Settings** | `POST /api/admin/ai/draft`, `GET/PUT /api/admin/settings`, `GET /api/admin/stats` |
| **Football** | `GET /api/football/leagues`, `GET /api/football/live`, `GET /api/football/standings/:league`, `GET /api/football/matches/:league`, `GET /api/football/topscorers/:league`, `GET /api/football/poller/status`, `POST /api/football/poller/trigger` |
| **CS Education** | `GET/POST /api/education/universities`, `GET/POST/PUT/DELETE /api/education/courses`, `GET/POST/DELETE /api/education/resources`, `GET/POST/DELETE /api/education/assessments`, `GET /api/education/assessments/:id/take`, `POST /api/education/assessments/:id/submit`, `POST /api/education/tutor/chat` |

---

## 🚀 Running Locally

```bash
# Install dependencies for both backend and dashboard
npm run install:all

# Start Backend API & Telegram Bot (port 5000)
npm run backend:dev

# Start React Administrator Dashboard (http://localhost:5173)
npm run dashboard:dev

# Build Dashboard for Production
npm run dashboard:build

# Run Backend Test Suites
npm run backend:test
```

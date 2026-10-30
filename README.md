# 🤖 Shelema Smart Bot

A modular, AI-powered, multilingual Telegram bot with a React administrator dashboard.

---

## 🌟 Overview

**Shelema Smart Bot** connects Telegram subscribers with administrators and educational resources. Built for scale and flexibility, it features an integrated **Ethiopian University Computer Science Education Center**, **Direct Messaging & Support Inbox**, AI assistance powered by **Google Gemini** (with OpenAI fallback architecture), dynamic form generation, and social portfolio links.

### Supported Languages
1. **Afaan Oromo** (`om`) — 🌳
2. **Amharic** (`am`) — 🇪🇹
3. **English** (`en`) — 🇬🇧

---

## 💬 Module 2: Direct Messaging & Support Desk

- **User-to-Admin Messaging:** Subscribers send inquiries via `/support <message>` or `/message <message>`.
- **Live Admin Forwarding:** Instant notification forwarded to configured admin Telegram ID.
- **Admin Inbox:** Interactive React dashboard inbox with status tabs (`open`, `in_progress`, `resolved`, `closed`), unread badges, and search.
- **Bi-directional Live Replies:** Admins reply directly from the dashboard inbox or via `/adminreply <telegramId> <text>` in Telegram. Replies are instantly dispatched to the user's Telegram chat.
- **Thread History & Resolution Tracking:** Messages are stored in MongoDB with read statuses, timestamps, and resolution states.

---

## 🎓 Phase 2: Ethiopian University Computer Science Education Center

### 1. University Navigation & Curricula
- **University Flow:** University → Program → Academic Year → Semester → Course → Learning Resources
- **Verified Public Ethiopian Universities:**
  - Addis Ababa University (AAU)
  - Addis Ababa Science and Technology University (AASTU)
  - Adama Science and Technology University (ASTU)
  - Haramaya University (HU)
  - University of Gondar (UoG)
  - Ambo University (AMBO)
  - Werabe University (WRU)
- **Harmonized 4-Year Modular Curriculum:** Covers Year 1 to Year 4 undergraduate Computer Science courses (Programming, OOP, Data Structures & Algorithms, Computer Architecture, Databases, Operating Systems, Software Engineering, Networks, Web Programming, Artificial Intelligence, and Computer Security).

### 2. Document & Learning Resource Management
- **Safe Formats:** PDF, DOC/DOCX, PPT/PPTX, TXT with a 25MB limit.
- **Categories:** Course Outlines, Lecture Notes, Student Handouts, Reference Materials, Assignments, Lab Manuals, Project Guides, Exam Prep.
- **Provenance & Verification:**
  - `official_university` — Verified institutional documents with citation provenance.
  - `admin_uploaded` — Community materials pending or confirmed by staff.
  - `ai_generated` — Clearly labeled AI study aids.
  - `example_project` — Reference implementations.

### 3. Examination & Practice Center
- **Assessments:** Quizzes, Midterms, Finals, Exit-Exam practice, and Mock Exams.
- **Protected Answer Keys:** Questions delivered during practice strip all correct choice flags (`isCorrect`) to prevent client-side inspection. Correct answers and detailed step-by-step explanations are revealed only upon submission.
- **Student Progress Tracking:** Scores, percentages, timestamps, and pass/fail history saved in MongoDB.

### 4. Worked Project Library
- Project guides across: Web Development, Database Systems, Data Structures & Algorithms, Software Engineering, Networking, Operating Systems, AI, and Mobile Apps.
- Includes requirements, database architectures, step-by-step instructions, and code snippets.

### 5. Grounded AI Education Tutor
- Powered by **Google Gemini 1.5 Flash**.
- **Grounded Responses:** Answers questions using verified course outlines and lecture notes retrieved from MongoDB Atlas.
- **Strict Provenance Labeling:** Cites verified documents when present. Clearly notes when explanations are general computer science concepts rather than university-specific documents.
- Multilingual support in Afaan Oromo, Amharic, and English.

---

## 🏗️ Technology Stack

- **Backend:** Node.js, Express 5, Telegraf 4, Multer, @google/generative-ai
- **Database:** MongoDB Atlas & Mongoose (Dedicated database: `shelema_smart_bot`)
- **Frontend Dashboard:** React 19, Vite 8, Tailwind CSS v4, Lucide Icons, Axios
- **AI Providers:** Google Gemini 1.5 Flash (Grounded Tutor) + Configurable OpenAI
- **Security:** Telegram HMAC-SHA256 identity verification & JWT Bearer RBAC (`user`, `moderator`, `admin`)

---

## 📡 API Endpoints

### Direct Messaging (`/api/messages`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/messages/inbox` | List support conversations with unread counts & status filters | Admin / Moderator |
| `GET` | `/api/messages/conversations/:id` | Get full message thread & mark as read | Admin / Moderator |
| `POST` | `/api/messages/conversations/:id/reply` | Dispatch admin reply directly to user's Telegram | Admin / Moderator |
| `PATCH`| `/api/messages/conversations/:id/status`| Update status (`open`, `in_progress`, `resolved`, `closed`) | Admin / Moderator |

### Education Center (`/api/education`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/education/universities` | List verified Ethiopian universities (with search & pagination) | Public |
| `GET` | `/api/education/universities/:id` | University profile with programs and course count | Public |
| `POST` | `/api/education/universities` | Create university | Admin / Moderator |
| `PATCH`| `/api/education/universities/:id/verify` | Verify / reject university provenance | Admin |
| `GET` | `/api/education/programs` | List academic programs (filterable by university) | Public |
| `GET` | `/api/education/courses` | List courses (filterable by university, year, semester, search) | Public |
| `GET` | `/api/education/courses/:id` | Course details, objectives, prerequisites, and resource count | Public |
| `GET` | `/api/education/resources` | List learning documents (filterable by course, format, status) | Public |
| `GET` | `/api/education/resources/download/:id` | Secure streaming document download | Public |
| `POST` | `/api/education/resources/upload` | Upload document (PDF, DOCX, PPTX, TXT) with provenance | Authenticated |
| `PATCH`| `/api/education/resources/:id/verify` | Review & verify resource | Admin / Moderator |
| `GET` | `/api/education/assessments` | List practice exams, exit exams & quizzes | Public |
| `GET` | `/api/education/assessments/:id/take` | Fetch practice test with answer keys stripped | Authenticated |
| `POST` | `/api/education/assessments/:id/submit` | Grade submission, record score, and return review | Authenticated |
| `GET` | `/api/education/assessments/history/me` | Student's past assessment scores and attempts | Authenticated |
| `GET` | `/api/education/projects` | Browse worked CS projects by category and difficulty | Public |
| `GET` | `/api/education/projects/:id` | Complete project guide, DB schema, and code snippets | Public |
| `POST` | `/api/education/tutor/chat` | Grounded AI CS Tutor consultation with course context | Public / Auth |
| `POST` | `/api/education/tutor/generate-quiz` | AI practice quiz generator (labeled AI-generated) | Public / Auth |

---

## 🤖 Telegram Bot Commands

- `/support <message>` — Send a support inquiry directly to the administration desk
- `/education` — Open the Computer Science Education Center menu
- `/universities` — Browse and select verified Ethiopian universities
- `/courses` — Explore courses for your selected university
- `/materials` — Access verified lecture notes and documents
- `/practice` — Take practice quizzes and exit-exam assessments
- `/projects` — Study worked CS projects and code snippets
- `/tutor <question>` — Ask the grounded AI Tutor in English, Afaan Oromo, or Amharic
- `/language` — Switch preferred language (`om`, `am`, `en`)
- `/profile` — View subscriber profile and active academic preferences
- `/social` — Official portfolio and channel links
- `/help` — Complete command directory

---

## 🚀 Running Locally

```bash
# Backend server
cd backend
npm run dev      # Starts on port 5000 with nodemon

# Run automated tests
npm test         # Runs 10/10 unit and integration tests

# React Administrator Dashboard
cd dashboard
npm run dev      # Starts on http://localhost:5173
```

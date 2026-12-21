<div align="center">

# 🎙️ Intervia Frontend

### The app behind AI-powered voice interviews

Practice interviews on your own, or let hiring teams run AI-assisted candidate assessments.

**[🚀 Live Demo](https://ai-intervia.vercel.app)** &nbsp;•&nbsp;
**[📊 Sample Report](https://ai-intervia.vercel.app/public/report/3ef327ec7bc47f14517078e0aa6bf602)** &nbsp;•&nbsp;
**[⚙️ Backend Repo](https://github.com/Aqib2110/AI_Interviewer_backend)**

<br>

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Gemini Live](https://img.shields.io/badge/Gemini_Live-1F2937?style=for-the-badge&logo=googlegemini&logoColor=8AB4F8)
![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-1F2937?style=for-the-badge&logo=cloudflare&logoColor=F38020)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

<br>

![Intervia landing page](docs/landing.png)

</div>

---

## 📊 Sample Candidate Report

See what a hiring team gets after an interview:

> ### 👉 [View a sample interview candidate report](https://ai-intervia.vercel.app/public/report/3ef327ec7bc47f14517078e0aa6bf602)

Every completed interview becomes a report with an overall score, per-skill results, the transcript and the video recording.

---

## 📸 A Look Inside

| | |
|---|---|
| ![Dashboard](docs/dashboard.png) | ![New interview](docs/new-interview.png) |
| **Organization dashboard** | **Creating an interview** |
| ![Interview room](docs/interview-room.png) | ![Report](docs/report.png) |
| **Live interview room** | **Report with score and skills** |

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🗣️ | **Live voice interview room** | Real-time conversation with an AI interviewer over Google Gemini Live |
| 📝 | **Live transcription** | Both sides of the conversation are transcribed as the interview runs |
| 🎥 | **Resilient recording** | Segment-based recording with the AI voice and microphone mixed into one track |
| ☁️ | **Direct uploads** | Presigned multipart uploads straight to Cloudflare R2 |
| 📄 | **Resume upload** | PDF and DOCX files up to 10 MB, used to set up an interview |
| 🏢 | **Multi-tenant workspaces** | Personal and organization accounts with Admin, HR and Viewer roles |
| ✉️ | **Invitations** | Invite team members, and candidates by email |
| 📈 | **Report viewer** | Overview, skills, interview, report and recording tabs |
| 🔗 | **Public reports** | Share a report by link, with no account needed |
| ⏱️ | **Server-synced timer** | The interview clock follows the server, with a wrap-up cue 30 seconds before the end |

---

## 🔄 How It Works

```mermaid
flowchart LR
    A[📝 Create interview] --> B[👤 Candidate joins<br/>in browser]
    B --> C[🎙️ Live AI interview<br/>Gemini Live]
    C --> D[💾 Recording uploaded<br/>to Cloudflare R2]
    D --> E[⚙️ Backend creates<br/>scores and report]
    E --> F[✅ Team reviews<br/>results]
```

The browser asks the backend for a short-lived token and opens a Gemini Live session with it. The candidate's microphone audio goes to the interviewer, the interviewer's voice plays back, and both sides are transcribed live.

The interview is recorded in segments and each segment is uploaded in parts, which reduces the risk of losing a recording if the connection drops.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **UI** | React, Tailwind CSS |
| **AI interviews** | Google Gemini Live API over WebSockets |
| **Recording** | MediaRecorder API, Web Audio API |
| **Uploads** | Presigned multipart uploads to Cloudflare R2 |
| **Hosting** | Vercel |

The API, database, background jobs and AI evaluation live in the [backend repository](https://github.com/Aqib2110/AI_Interviewer_backend).

---

## 🚀 Getting Started

> [!NOTE]
> This is the frontend. It needs the [backend](https://github.com/Aqib2110/AI_Interviewer_backend) running to work.

### Prerequisites

- Node.js
- The Intervia backend running locally

### 1. Clone and install

```bash
git clone https://github.com/Aqib2110/AI-Interviewer-frontend.git
cd AI-Interviewer-frontend
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
REACT_APP_API_URL=http://localhost:3001
REACT_APP_GEMINI_LIVE_MODEL=""
```

> [!IMPORTANT]
> `REACT_APP_GEMINI_LIVE_MODEL` must match the Gemini Live model used by the backend.

> [!WARNING]
> Never commit your `.env` file.

### 3. Start the app

```bash
npm start
```

The app runs at `http://localhost:3000`.

---

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm start` | Starts the development server |
| `npm run build` | Creates a production build |

---

## 🔗 Links

| Resource | URL |
|---|---|
| Live application | https://ai-intervia.vercel.app |
| Sample report | [View report](https://ai-intervia.vercel.app/public/report/3ef327ec7bc47f14517078e0aa6bf602) |
| Frontend repository | https://github.com/Aqib2110/AI-Interviewer-frontend |
| Backend repository | https://github.com/Aqib2110/AI_Interviewer_backend |

---

## 📜 License

This project is available for viewing as part of my development portfolio.
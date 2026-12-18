# 🚀 SkillMap AI — Interactive AI-Powered Learning & Skill Discovery Platform

**Live Web App:** [https://web.app](https://web.app)  
**Platform Support:** Web Application, Progressive Web App (PWA), & Android Native Wrapper (TWA)

---

## 📌 Project Overview
**SkillMap AI** is an interactive, AI-driven personalized learning platform designed to help students explore technical domains, build structured weekly learning roadmaps, solve live coding challenges, and interact with **SKY**, a multilingual AI mentor powered by **Google Gemini**.

---

## ✨ Key Features
- **🤖 SKY AI Companion:** Multilingual AI mentor supporting English, Hindi, Spanish, French, German, and Japanese with voice interaction (Web Speech API).
- **🧭 AI Skill Discovery & Roadmaps:** Generates personalized learning worlds, weekly goals, and step-by-step action plans based on user interests, experience level, and weekly hours.
- **💻 Interactive Coding Challenges & Micro-Labs:** Built-in browser code runner with automated test cases and AI-powered code reviews (`requestChallengeReview`).
- **🏆 Gamified Progression System:** Tracks user XP, levels, daily streaks, and achievement showcases.
- **☁️ Cloud Sync & Offline Preview:** Supports local preview mode as well as Google Sign-In with Firebase Firestore cloud synchronization.
- **📱 Cross-Platform Mobile App:** Packaged as a full-screen Android APK using Progressive Web App (PWA) standards, Service Workers, and Trusted Web Activity (TWA) with Digital Asset Links.

---

## 🛠️ Complete Tech Stack & Tools

| Layer / Category | Technologies & Tools Used | Purpose |
| :--- | :--- | :--- |
| **AI & LLM** | Google Gemini API (`gemini-3.5-flash-lite`), Google AI Studio | AI mentor responses, skill recommendations, and automated code feedback |
| **Frontend** | React, TypeScript, Vite | Component-based SPA architecture and fast production bundling |
| **Styling & 3D UI** | Tailwind CSS, Custom CSS, 3D Sky Avatar | Responsive mobile-first UI, dark/light themes, and interactive worlds |
| **Backend & Auth** | Firebase Firestore, Firebase Authentication | Real-time cloud database sync and Google OAuth sign-in |
| **Hosting & DevOps** | Firebase Hosting, Google Cloud Shell, Git & GitHub | Global HTTPS deployment and version control |
| **Mobile Packaging** | PWA (`manifest.json`, `sw.js`), PWABuilder, TWA, `apksigner` | Full-screen standalone Android APK generation and verification |
| **Voice & Speech** | Web Speech API | Voice input and speech synthesis for multilingual accessibility |

---

## 📂 Project Structure
```text
skillmapAI/
├── public/
│   ├── .well-known/assetlinks.json   # Android TWA domain verification
│   ├── manifest.json                 # PWA configuration & icons
│   └── sw.js                         # Service Worker for offline/install support
├── src/
│   ├── components/                   # UI views (ExploreHub, SkillWorlds, CodingChallenges, SKY Drawer)
│   ├── data/                         # Structured curriculum & learning worlds
│   ├── hooks/                        # State & progression store (useSkillMapStore)
│   ├── lib/                          # Gemini API client, code runner, Firebase & speech utilities
│   └── types/                        # TypeScript interfaces
├── firebase.json                     # Firebase Hosting rules
├── firestore.rules                   # Firestore database security rules
└── vite.config.ts                    # Vite build configuration
```

---

## ⚙️ Run Locally

### Prerequisites
- Node.js (v18+)
- A valid Google Gemini API Key

### Setup Steps
1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd skillmapAI
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Create a `.env.local` file in the root directory and add your Gemini API key:
   ```env
   VITE_GEMINI_API_KEY="your_gemini_api_key_here"
   ```
4. **Start the development server:**
   ```bash
   npm run dev
   ```

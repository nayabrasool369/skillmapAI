🚀 SkillMap AI — Interactive AI-Powered Learning & Skill Discovery Platform

Live Web App: web.app
GitHub Repository:  https://skillmap-ai-b836a.web.app
Platform Support: Web Application, Progressive Web App (PWA), & Android Native Wrapper (TWA)

📌 Project Overview

SkillMap AI is an interactive, AI-driven personalized learning platform designed to help students explore technical domains, build structured weekly learning roadmaps, solve live coding challenges, and interact with SKY, a multilingual AI mentor powered by Google Gemini.

✨ Key Features

• 🤖 SKY AI Companion: Multilingual AI mentor supporting English, Hindi, Spanish, French, German, and Japanese with voice interaction (Web Speech API).
• 🧭 AI Skill Discovery & Roadmaps: Generates personalized learning worlds, weekly goals, and step-by-step action plans based on user interests, experience level, and weekly hours.
• 💻 Interactive Coding Challenges & Micro-Labs: Built-in browser code runner with automated test cases and AI-powered code reviews (requestChallengeReview).
• 🏆 Gamified Progression System: Tracks user XP, levels, daily streaks, and achievement showcases.
• ☁️ Cloud Sync & Offline Preview: Supports local preview mode as well as Google Sign-In with Firebase Firestore cloud synchronization.
• 📱 Cross-Platform Mobile App: Packaged as a full-screen Android APK using Progressive Web App (PWA) standards, Service Workers, and Trusted Web Activity (TWA) with Digital Asset Links.

🛠️ Complete Tech Stack & Tools


Layer / Category	Technologies & Tools Used	Purpose
AI & LLM
	Google Gemini API (gemini-3.5-flash-lite), Google AI Studio	AI mentor responses, skill recommendations, and automated code feedback
Frontend
	React, TypeScript, Vite	Component-based SPA architecture and fast production bundling
Styling & 3D UI
	Tailwind CSS, Custom CSS, 3D Sky Avatar	Responsive mobile-first UI, dark/light themes, and interactive worlds
Backend & Auth
	Firebase Firestore, Firebase Authentication	Real-time cloud database sync and Google OAuth sign-in
Hosting & DevOps
	Firebase Hosting, Google Cloud Shell, Git & GitHub Actions	Global HTTPS deployment, version control, and automated CI/CD testing
QA & Security
	Selenium, Appium, Custom SAST/API Scanner, Load Runner (xlsx)	End-to-end web/mobile testing, security auditing, and baseline load testing
Mobile Packaging
	PWA (manifest.json, sw.js), PWABuilder, TWA, apksigner	Full-screen standalone Android APK generation and verification
Voice & Speech
	Web Speech API	Voice input and speech synthesis for multilingual accessibility


🧪 Automated Testing & Quality Assurance Suites

All test suites run automatically via GitHub Actions (.github/workflows/all-tests.yml) and generate downloadable Excel and Markdown artifacts on every push:

Test Suite	Script Location	Details & Output Report
Core Unit & Type Checks
	src/lib/*.test.ts	TypeScript validation (tsc --noEmit) & core progression/challenge unit tests
Selenium Web E2E
	selenium-tests/tests/login-tests.js	300 automated web E2E test cases → selenium-test-report.xlsx
Appium Mobile E2E
	appium-tests/app-tests.js	300 Android (com.skillmap.ai) E2E test cases → appium-test-report.xlsx
Security & SAST Audit
	security-scanner/run-security-audit.js	SAST, API endpoint inventory & dependency scan → findings.xlsx, endpoint-inventory.xlsx, & Markdown reports
Baseline Load Testing
	load-tests/baseline-load.js	100 concurrent virtual users for 60s (RPS, Avg, Min, Max latency) → load-test-report.xlsx


📂 Project Structure

Show Code
Download diagram SVG

⚙️ Run Locally


Prerequisites

• Node.js (v18+)
• A valid Google Gemini API Key

Setup Steps

1. Clone the repository:bash
git clone https://github.com/nayabrasool369/skillmapAI.git
cd skillmapAI
Use code with caution.
2. Install dependencies:bash
npm install --legacy-peer-deps
Use code with caution.
3. Configure environment variables:
Create a .env.local file in the root directory and add your Gemini API key:env
VITE_GEMINI_API_KEY="your_gemini_api_key_here"
Use code with caution.
4. Start the development server:bash
npm run dev
Use code with caution.

---

### Scan to Install Android App (APK)
![Scan to Download SkillMap AI APK](public/apk-qr.png)

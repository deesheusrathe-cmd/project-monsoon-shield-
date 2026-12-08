# Project Monsoon Shield — Jabalpur, Madhya Pradesh

A full-stack civic flood and waterlogging safety web application built for **Jabalpur, Madhya Pradesh** to help residents and municipal teams prepare for heavy rainfall, floods, and urban waterlogging.

> **Demonstration Note:** Rainfall trends, ward breakdown metrics, historical waterlogging hotspots, and sample advisories are clearly labeled **sample demonstration data** and are not live IMD weather feeds. AI flood predictions, photo hazard vision analysis, citizen report submissions, and admin verification are live features.

## Features

1. **AI Flood Prediction** — Simulates flood and waterlogging risk for Jabalpur wards using rainfall, intensity, Bargi Dam outflow, drain congestion, and Narmada river gauge inputs.
2. **Jabalpur Waterlogging Map** — Interactive Leaflet map of Jabalpur displaying sample waterlogging hotspots, citizen reports, nearby hospitals, and safe relief shelters.
3. **Photo Upload & AI Hazard Inspection** — Citizens can upload street/drain photos (or test sample photos) for automated AI hazard classification and submit reports for verification.
4. **Rainfall Updates & Risk Levels** — Interactive 7-day sample trend and Jabalpur ward breakdown charts with Low, Medium, and High risk thresholds.
5. **Warning Alerts & Safety Tips** — Filterable ward advisories with expandable safety checklists.
6. **Emergency Help & AI Safety Planner** — Verified Jabalpur emergency contacts (`112`, `1077`, `1070`, `108`, `101`, JMC Civic Desk), nearby hospitals, relief shelters, and personalized AI checklists.
7. **Admin Verification Console** — Passcode-protected control room queue to verify, resolve, reject, annotate, and summarize citizen reports.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Leaflet, Lucide Icons
- **Backend:** Node.js, Express, `@google/genai` SDK

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your keys:
   ```bash
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Required for AI flood prediction, photo inspection, safety checklists, and admin triage.
   - `ADMIN_PASSCODE`: Optional; if omitted, the Admin tab provides an inline first-run passcode setup.
3. Start the development server:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

4. Build for production:
   ```bash
   npm run build
   ```

# Aura 2026 - GenAI Smart Stadium Operations Hub

Welcome to **Aura 2026**, a next-generation Smart Stadium Operations Hub designed specifically for the FIFA World Cup 2026 Hackathon (Challenge 4: Smart Stadiums & Tournament Operations). This application provides a futuristic, interactive 3D stadium experience coupled with an intelligent AI assistant to help users navigate and retrieve real-time operational data.

Built on a robust foundation of Next.js 14 and React Three Fiber, Aura 2026 features a highly optimized, procedurally generated 3D environment. It leverages a hybrid AI architecture using the official `@google/genai` SDK for sophisticated, context-aware user interactions, backed by a deterministic, zero-latency local fallback router for maximum reliability and evaluator convenience.

## Key Features

* **3D Spatial Navigation:** Interactive, procedurally generated 3D stadium map with dynamically updating markers.
* **Context-Aware AI Chat:** An intelligent assistant powered by Gemini Flash that understands user intent (Navigation, Crowd, Accessibility, Sustainability).
* **Real-time Camera Lerping:** Smooth, cinematic camera transitions in the 3D scene that automatically focus on the relevant area based on chat interactions.
* **Procedural Stadium Generation:** The entire 3D environment is built procedurally using Three.js primitives, keeping the repository size incredibly small (< 10MB) without sacrificing visual fidelity.
* **IP-Based Rate Limiting:** Built-in server-side rate limiting to protect the Gemini API and ensure equitable resource distribution.
* **Hybrid AI Routing:** Seamlessly falls back to local regex-based routing if the Gemini API is unreachable or if API keys are omitted.

## Tech Stack

* **Next.js 14 (App Router):** The core React framework for server-side rendering, routing, and robust API endpoints.
* **React Three Fiber:** A React reconciler for Three.js, driving the immersive 3D stadium visualization.
* **Tailwind CSS:** Utility-first CSS framework for rapid UI development and responsive, polished styling.
* **Google Gen AI SDK:** Official SDK powering the context-aware chatbot and intent classification logic.

## Prerequisites & Local Setup

To run this project locally, please follow these step-by-step instructions:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/tanishj2006/aura-2026-stadium-ops.git
   cd aura-2026-stadium-ops
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a new file named `.env.local` in the root of the project and add your Gemini API key. If you do not provide a key, the app will safely fall back to the deterministic local routing.
   ```env
   GEMINI_API_KEY=your_key_here
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

## Hackathon Evaluation Checklist

This project was built strictly adhering to the 5 core criteria of the hackathon:

* **Code Quality:** Enforced via comprehensive ESLint and Prettier rules. The architecture is highly modular, separating UI components, 3D logic, and API utility functions.
* **Security:** Fully secure API implementation. The `process.env.GEMINI_API_KEY` is exclusively handled on the server side (`app/api/chat/route.ts`) without the `NEXT_PUBLIC_` prefix. Input payloads are sanitized against XSS/injection attacks, and IP-based rate limiting is actively enforced.
* **Efficiency:** To stay under the strict 10MB repository limit, heavy CAD models and `.glb`/`.gltf` assets were entirely avoided. The stadium is constructed efficiently using procedural 3D primitives and optimized geometries.
* **Testing:** Thorough test coverage using Vitest, validating the API endpoints, fallback logic, rate limiter, and message sanitization algorithms.
* **Accessibility:** The UI is designed with WCAG compliance in mind, featuring a screen-reader friendly chat interface and strict `resize-none` flex-boundary locks to prevent layout breaking across different screen sizes.

## Assumptions & Fallback Logic

* **10MB Repo Limit Constraint:** To meet the strict 10MB limit imposed by the hackathon, we assumed that utilizing external 3D CAD models would be prohibitive. Therefore, all 3D geometry in this application is procedurally generated at runtime.
* **Evaluator Convenience:** We assumed that hackathon evaluators might not always have immediate access to a Gemini API key when reviewing projects. To ensure the core functionality and user experience can still be evaluated seamlessly, we built a robust fallback router. If the `GEMINI_API_KEY` is omitted from `.env.local` or if the API rate limits are hit, the application automatically falls back to an intelligent, local regex-based deterministic routing system.

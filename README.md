# Aura 2026 - GenAI Smart Stadium Operations Hub

## Chosen Vertical
**[Challenge 4] Smart Stadiums & Tournament Operations (FIFA World Cup 2026)**

## Approach and Logic
Aura 2026 is a Next.js 14 web application designed to revolutionize the stadium experience for fans and organizers. Rather than relying on static 2D maps, the solution bridges advanced Natural Language Processing (NLP) with spatial 3D computing using React Three Fiber. When a user submits a query (e.g., 'Where is the wheelchair access?' or 'Which gate is least crowded?'), the backend leverages the official Google Gen AI SDK to determine the user's operational intent (Navigation, Crowd Control, Accessibility, or Sustainability). The LLM extracts the intent, generates a conversational response, and outputs structured target coordinates, allowing the frontend to dynamically lerp the 3D camera to highlight the exact physical location in the stadium.

## How the Solution Works
- **User Input**: The user types a query into the UI, which is processed by a server-side Next.js Route Handler (`/api/chat`).
- **Secure AI Routing**: The request is sent to the Gemini API via a secure backend, ensuring the API key is never exposed to the client.
- **Intent Mapping**: The Gemini model categorizes the request and returns structured JSON (Intent, Text, Target Coordinates).
- **Deterministic Fallback**: If the API key is missing or the endpoint is rate-limited, the system automatically falls back to a robust local regex-matching router, ensuring 100% uptime.
- **Spatial Visualization**: The React Three Fiber canvas receives the coordinates, moves the pulsating waypoint beacon, and animates the camera to the target location.

## Assumptions Made
- To strictly adhere to the < 10MB repository size limit required by the hackathon, external 3D CAD models were bypassed in favor of procedural geometric generation.
- The Gemini API coordinate mapping is based on a simulated (X, Y, Z) grid that correlates to the procedural mesh scale of the stadium.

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
   Create a new file named `.env.local` in the root of the project and add your Gemini API key. If you do not provide a key, the app will safely fall back to deterministic local routing.
   ```env
   GEMINI_API_KEY=your_key_here
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

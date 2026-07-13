import { GoogleGenAI } from '@google/genai';
import { type NextRequest, NextResponse } from 'next/server';

import { localFallback, parseGeminiOutput, sanitizeMessage } from '@/lib/chat-utils';
import { checkRateLimit } from '@/lib/rate-limit';
import type { AIResponse } from '@/types';

// ─── System instruction ────────────────────────────────────────────────────────
//
// Overrides the shared SYSTEM_PROMPT with a schema-aware instruction that also
// accepts the broader "general" intent the user requested.
const SDK_SYSTEM_INSTRUCTION =
  'You are a FIFA 2026 Stadium Assistant. ' +
  'Output ONLY a valid JSON object: { "intent": "navigation"|"crowd"|"accessibility"|"sustainability"|"general", "reply": string, "targetCoords": [number, number, number] }. ' +
  'Never include raw coordinate numbers in the reply text — keep replies natural and conversational. ' +
  'Map user intents strictly to these targetCoords: ' +
  'Navigation = [0, 5, 90], ' +
  'Crowd = [90, 5, 0], ' +
  'Accessibility = [-40, 16, -40], ' +
  'Sustainability = [0, 5, -90], ' +
  'General = [0, 5, 0]. ' +
  'You must map specific location requests exactly as follows: Gate A = [0, 5, 90]. Gate B = [90, 5, 0]. Gate C = [0, 5, -90]. If the user asks for Gate C or Entrance C, you MUST output the targetCoords [0, 5, -90]. ' +
  'No markdown fences. No extra text. Just the JSON object.';

// ─── Gemini SDK integration ────────────────────────────────────────────────────

/**
 * Calls the Gemini API via the official @google/genai SDK with up to 3 attempts.
 * Retries after a 1.5 s pause on 503 (model overloaded). Any other error or a
 * final-attempt failure is re-thrown so the route can fall back gracefully.
 */
async function callGeminiSdk(apiKey: string, message: string): Promise<AIResponse> {
  const ai = new GoogleGenAI({ apiKey });

  let attempts = 3;

  while (attempts > 0) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-flash-lite-latest',
        contents: message,
        config: {
          systemInstruction: SDK_SYSTEM_INSTRUCTION,
          temperature: 0.4,
          maxOutputTokens: 300,
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text ?? '';
      if (!rawText) throw new Error('Empty response from Gemini SDK');

      // parseGeminiOutput validates the shape and stamps isLive: true
      return parseGeminiOutput(rawText, message);
    } catch (error: unknown) {
      attempts--;

      const status = (error as { status?: number })?.status;

      // 503 = model overloaded — wait and retry if we still have attempts left
      if (status === 503 && attempts > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      // 404 / 400 / final attempt — escalate to the caller
      throw error;
    }
  }

  throw new Error('Gemini: failed after all retry attempts');
}

// ─── Route Handler ────────────────────────────────────────────────────────────

/**
 * Handles POST requests to the /api/chat endpoint.
 * Implements rate limiting, input sanitization, and calls the Gemini SDK.
 * Falls back to local processing if the SDK fails or is unavailable.
 *
 * @param request - The incoming Next.js API request
 * @returns A JSON response containing the AI intent, reply, and coordinates
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // 0. Rate Limiting
  const ip = request.headers.get('x-forwarded-for') ?? request.ip ?? 'unknown';

  const rateLimitResponse = checkRateLimit(ip);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  // 1. Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // 2. Validate and sanitize
  let sanitizedMessage: string;
  try {
    const rawMessage = (body as Record<string, unknown>)?.message;
    sanitizedMessage = sanitizeMessage(rawMessage);
  } catch (err) {
    const message = err instanceof RangeError ? err.message : 'Invalid request';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // 3. Hybrid: SDK if key present, else local fallback
  const apiKey = process.env.GEMINI_API_KEY;

  let result: AIResponse;

  if (apiKey && apiKey.trim().length > 0) {
    try {
      result = await callGeminiSdk(apiKey, sanitizedMessage);
    } catch {
      // Fall back gracefully — never expose SDK error details to the client
      result = localFallback(sanitizedMessage);
    }
  } else {
    result = localFallback(sanitizedMessage);
  }

  return NextResponse.json(result, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// Disallow all other HTTP methods explicitly
/**
 * Handles GET requests to explicitly disallow them.
 * @returns A 405 Method Not Allowed response.
 */
export function GET(): NextResponse {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

import type { ChatIntent, ChatResponseBody } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

/** Max characters accepted from the client — prevents prompt injection via huge payloads */
export const MAX_MESSAGE_LENGTH = 500;

/** Allowed characters: unicode letters/numbers, spaces, punctuation. No HTML or path chars. */
export const INPUT_SANITIZE_PATTERN = /[<>{}[\]\\/|`$]/g;

/** Zone coordinates in the 3D scene for each intent category */
export const INTENT_COORDS: Record<ChatIntent, [number, number, number]> = {
  navigation:     [0,   5,  90], // Gate A — exterior front wall (signboard offset)
  crowd:          [90,  5,   0], // Gate B (Crowd) — exterior right wall (signboard offset)
  accessibility:  [-40, 16, -40], // Accessible Seating — elevated stands
  sustainability: [0,   5, -90], // Gate C (Metro) — exterior back wall (signboard offset)
};

// ─── Keyword-based Local Fallback ─────────────────────────────────────────────

interface FallbackEntry {
  keywords: string[];
  intent: ChatIntent;
  reply: string;
}

const FALLBACK_ENTRIES: FallbackEntry[] = [
  {
    keywords: [
      'gate',
      'enter',
      'exit',
      'where',
      'go',
      'find',
      'direction',
      'route',
      'seat',
      'section',
      'level',
      'floor',
      'stand',
    ],
    intent: 'navigation',
    reply:
      'I can guide you! The main entry gates are colour-coded on the 3D map. Gate A (North) and Gate C (South) have the shortest queues right now. Your highlighted route is shown in blue.',
  },
  {
    keywords: [
      'crowd',
      'full',
      'capacity',
      'busy',
      'people',
      'density',
      'wait',
      'queue',
      'congestion',
      'occupancy',
    ],
    intent: 'crowd',
    reply:
      'Current crowd density is at 74% overall. The East Wing is the calmest zone at 52% — a great option if you want more space. The North Stand is approaching 91% and is flagged amber.',
  },
  {
    keywords: [
      'wheelchair',
      'accessible',
      'disabled',
      'mobility',
      'elevator',
      'lift',
      'ramp',
      'assistance',
      'special needs',
    ],
    intent: 'accessibility',
    reply:
      'Accessible entrances are at Gates B and D. Three elevators serve all levels — highlighted in gold on the map. Dedicated viewing platforms are available in Zones E4 and W4 with companion seating.',
  },
  {
    keywords: [
      'green',
      'solar',
      'energy',
      'recycle',
      'water',
      'carbon',
      'eco',
      'sustainability',
      'environment',
      'emission',
      'waste',
    ],
    intent: 'sustainability',
    reply:
      'This stadium runs on 87% renewable energy today. Solar panels on the roof are generating 2.4 MW. Water recycling is active across all concourse zones. Carbon offset for this event: 340 tonnes.',
  },
];

/**
 * Classifies the message using keyword matching and returns a structured response.
 * Runs entirely in-process — no network calls.
 *
 * Exported for unit testing.
 */
export function localFallback(message: string): ChatResponseBody {
  const lower = message.toLowerCase();

  if (lower.includes('gate c') || lower.includes('entrance c')) {
    return {
      intent: 'sustainability',
      reply: 'Gate C (Metro Transit entrance) is located on the north-west side of the exterior perimeter.',
      targetCoords: [0, 5, -90],
      isLive: false,
    };
  }
  if (lower.includes('gate b')) {
    return {
      intent: 'crowd',
      reply: 'Gate B (Crowd Wing) is located on the eastern side of the stadium perimeter.',
      targetCoords: [90, 5, 0],
      isLive: false,
    };
  }

  for (const entry of FALLBACK_ENTRIES) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return {
        intent: entry.intent,
        reply: entry.reply,
        targetCoords: INTENT_COORDS[entry.intent],
        isLive: false,
      };
    }
  }

  // Default: general navigation response
  return {
    intent: 'navigation',
    reply:
      "I'm your Aura 2026 stadium assistant. You can ask me about directions, crowd levels, accessibility, or sustainability. How can I help?",
    targetCoords: INTENT_COORDS.navigation,
    isLive: false,
  };
}

// ─── Gemini API Integration ───────────────────────────────────────────────────

export const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent';

export const SYSTEM_PROMPT = `You are a FIFA 2026 Stadium Assistant.
Your responses must always be a valid JSON object with exactly these fields:
- "intent": one of "navigation" | "crowd" | "accessibility" | "sustainability"
- "reply": a concise, helpful, conversational response (2 sentences max). Never include raw coordinate numbers in the reply.
- "targetCoords": [x, y, z] strictly from this map: navigation=[0,5,90], crowd=[90,5,0], accessibility=[-40,16,-40], sustainability=[0,5,-90]

Map user intents strictly: Navigation/Gate A = [0,5,90], Crowd/East Wing = [90,5,0], Accessibility = [-40,16,-40], Sustainability/Transit = [0,5,-90], General = [0,5,0].

Respond ONLY with the JSON object. No markdown fences. No extra text.`;

/**
 * Parses a Gemini response text into a typed ChatResponseBody.
 * Falls back to localFallback if the model output is malformed.
 *
 * Exported for unit testing.
 */
export function parseGeminiOutput(raw: string, message: string): ChatResponseBody {
  const VALID_INTENTS = new Set<ChatIntent>([
    'navigation',
    'crowd',
    'accessibility',
    'sustainability',
  ]);

  try {
    // Strip potential markdown fences the model may add despite instructions
    const cleaned = raw.replace(/```(?:json)?/g, '').trim();
    const parsed: unknown = JSON.parse(cleaned);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('intent' in parsed) ||
      !('reply' in parsed) ||
      !('targetCoords' in parsed)
    ) {
      return localFallback(message);
    }

    const obj = parsed as Record<string, unknown>;
    const intent = obj['intent'];
    const reply = obj['reply'];
    const coords = obj['targetCoords'];

    if (
      typeof intent !== 'string' ||
      !VALID_INTENTS.has(intent as ChatIntent) ||
      typeof reply !== 'string' ||
      !Array.isArray(coords) ||
      coords.length !== 3 ||
      coords.some((c) => typeof c !== 'number')
    ) {
      return localFallback(message);
    }

    return {
      intent: intent as ChatIntent,
      reply: reply.slice(0, 800), // cap reply length
      targetCoords: coords as [number, number, number],
      isLive: true,
    };
  } catch {
    return localFallback(message);
  }
}

// ─── Input Sanitization ───────────────────────────────────────────────────────

/**
 * Sanitizes a raw string input:
 * - Trims whitespace
 * - Removes HTML/shell-injection characters
 * - Enforces max length
 * - Rejects empty strings
 *
 * Exported for unit testing.
 */
export function sanitizeMessage(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new RangeError('Message must be a string');
  }

  const trimmed = raw.trim().slice(0, MAX_MESSAGE_LENGTH);
  const sanitized = trimmed.replace(INPUT_SANITIZE_PATTERN, '');

  if (sanitized.length === 0) {
    throw new RangeError('Message is empty after sanitization');
  }

  return sanitized;
}

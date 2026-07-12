/**
 * Unit tests for /api/chat route handler.
 *
 * Covers:
 *  - sanitizeMessage: injection stripping, length cap, type guard, empty rejection
 *  - localFallback: keyword-to-intent classification, default intent, coord shape
 *  - parseGeminiOutput: valid JSON, malformed JSON, invalid shape, markdown fence strip
 *  - POST handler: 400 on bad JSON, 400 on empty/invalid message, 200 with fallback
 *    when GEMINI_API_KEY is absent, graceful fallback when Gemini fetch fails
 *
 * @vitest-environment node
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

// ── Mock next/server BEFORE importing the route ──────────────────────────────
// Vitest hoists vi.mock() calls, so the mock is in place when route.ts loads.
vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((body: unknown, init?: { status?: number }) => ({
      _body: body,
      _status: init?.status ?? 200,
    })),
  },
}));

// ── Import after mock is registered ──────────────────────────────────────────
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { GET, POST } from '@/app/api/chat/route';
import {
  localFallback,
  parseGeminiOutput,
  sanitizeMessage,
} from '@/lib/chat-utils';
import type { AIResponse } from '@/types';


// ── Helpers ───────────────────────────────────────────────────────────────────

let mockIpCounter = 0;

/** Creates a minimal mock NextRequest with a JSON body */
function mockRequest(body: unknown, malformed = false): NextRequest {
  const ip = `127.0.0.${++mockIpCounter}`;
  return {
    json: malformed
      ? () => Promise.reject(new SyntaxError('Bad JSON'))
      : () => Promise.resolve(body),
    headers: {
      get: (key: string) => (key === 'x-forwarded-for' ? ip : null),
    },
    ip: ip,
  } as unknown as NextRequest;
}

/** Typed spy on NextResponse.json */
const jsonSpy = () => vi.mocked(NextResponse.json);

// ─────────────────────────────────────────────────────────────────────────────
// sanitizeMessage
// ─────────────────────────────────────────────────────────────────────────────

describe('sanitizeMessage', () => {
  it('trims leading and trailing whitespace', () => {
    expect(sanitizeMessage('  hello  ')).toBe('hello');
  });

  it('removes HTML angle-bracket injection characters', () => {
    expect(sanitizeMessage('<script>xss</script>')).toBe('scriptxssscript');
  });

  it('removes all characters in the injection pattern: < > { } [ ] \\ / | ` $', () => {
    // Note: spaces within the string survive stripping (they are not in the pattern)
    const result = sanitizeMessage('<>{  }[]\\/{pipe}{backtick}$'.replace('{pipe}', '|').replace('{backtick}', '`'));
    // All injection chars stripped; only the 2 interior spaces remain
    expect(result).toBe('  ');
  });

  it('removing every injection char from a string with no spaces yields empty → throws', () => {
    expect(() => sanitizeMessage('<>{}[]\\/|`$')).toThrow(RangeError);
  });

  it('throws RangeError when message is all injection chars (empty after sanitization)', () => {
    expect(() => sanitizeMessage('<<<>>>')).toThrow(RangeError);
    expect(() => sanitizeMessage('<<<>>>')).toThrow('Message is empty after sanitization');
  });

  it('throws RangeError when raw input is not a string', () => {
    expect(() => sanitizeMessage(42)).toThrow(RangeError);
    expect(() => sanitizeMessage(null)).toThrow('Message must be a string');
    expect(() => sanitizeMessage(undefined)).toThrow('Message must be a string');
    expect(() => sanitizeMessage({})).toThrow('Message must be a string');
  });

  it('throws RangeError for empty string', () => {
    expect(() => sanitizeMessage('')).toThrow(RangeError);
  });

  it('throws RangeError for whitespace-only string', () => {
    expect(() => sanitizeMessage('   ')).toThrow(RangeError);
  });

  it('truncates messages over 500 characters', () => {
    const long = 'a'.repeat(600);
    const result = sanitizeMessage(long);
    expect(result.length).toBe(500);
  });

  it('preserves normal alphanumeric and punctuation characters', () => {
    const safe = 'Where is Gate A? I need directions!';
    expect(sanitizeMessage(safe)).toBe(safe);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// localFallback
// ─────────────────────────────────────────────────────────────────────────────

describe('localFallback', () => {
  const VALID_INTENTS = ['navigation', 'crowd', 'accessibility', 'sustainability'];

  it('returns navigation intent for "gate" keyword', () => {
    const res = localFallback('Where is the gate?');
    expect(res.intent).toBe('navigation');
    expect(res.targetCoords).toEqual([0, 5, 90]);
  });

  it('returns navigation intent for "where" keyword', () => {
    expect(localFallback('where is my seat').intent).toBe('navigation');
  });

  it('returns navigation intent for "direction" keyword', () => {
    expect(localFallback('I need directions to section 14').intent).toBe('navigation');
  });

  it('returns crowd intent for "crowded" keyword', () => {
    const res = localFallback('Is it busy near East Wing?');
    expect(res.intent).toBe('crowd');
    expect(res.targetCoords).toEqual([90, 5, 0]);
  });

  it('returns crowd intent for "capacity" keyword', () => {
    expect(localFallback('What is the capacity today?').intent).toBe('crowd');
  });

  it('returns crowd intent for "queue" keyword', () => {
    expect(localFallback('How long is the queue?').intent).toBe('crowd');
  });

  it('returns accessibility intent for "wheelchair" keyword', () => {
    const res = localFallback('wheelchair access please');
    expect(res.intent).toBe('accessibility');
    expect(res.targetCoords).toEqual([-40, 16, -40]);
  });

  it('returns accessibility intent for "elevator" keyword', () => {
    // Use a message that does NOT accidentally match navigation keywords like 'enter'
    expect(localFallback('lift elevator mobility').intent).toBe('accessibility');
  });

  it('returns accessibility intent for "ramp" keyword', () => {
    expect(localFallback('Is there a ramp available?').intent).toBe('accessibility');
  });

  it('returns sustainability intent for "solar" keyword', () => {
    const res = localFallback('tell me about solar panels');
    expect(res.intent).toBe('sustainability');
    expect(res.targetCoords).toEqual([0, 5, -90]);
  });

  it('returns sustainability intent for "carbon" keyword', () => {
    expect(localFallback('What is the carbon footprint?').intent).toBe('sustainability');
  });

  it('returns sustainability intent for "recycle" keyword', () => {
    expect(localFallback('Do you recycle here?').intent).toBe('sustainability');
  });

  it('returns navigation as default for unrecognised messages', () => {
    const res = localFallback('xyz123 random nonsense');
    expect(res.intent).toBe('navigation');
    expect(res.targetCoords).toEqual([0, 5, 90]);
  });

  it('is case-insensitive', () => {
    expect(localFallback('CROWD DENSITY').intent).toBe('crowd');
    expect(localFallback('SOLAR ENERGY').intent).toBe('sustainability');
  });

  it('always returns a reply string with length > 0', () => {
    VALID_INTENTS.forEach((intent) => {
      const res = localFallback(intent);
      expect(res.reply.length).toBeGreaterThan(0);
    });
  });

  it('always returns targetCoords as a 3-tuple of numbers', () => {
    ['gate', 'crowd', 'wheelchair', 'solar', 'unknown'].forEach((msg) => {
      const res = localFallback(msg);
      expect(res.targetCoords).toHaveLength(3);
      res.targetCoords.forEach((c) => expect(typeof c).toBe('number'));
    });
  });

  it('returns sustainability intent for uppercase "GATE C" keyword', () => {
    const res = localFallback('I want to go to GATE C');
    expect(res.intent).toBe('sustainability');
    expect(res.targetCoords).toEqual([0, 5, -90]);
  });

  it('returns sustainability intent for conversational "which way to gate c?" keyword', () => {
    const res = localFallback('which way to gate c?');
    expect(res.intent).toBe('sustainability');
    expect(res.targetCoords).toEqual([0, 5, -90]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// parseGeminiOutput
// ─────────────────────────────────────────────────────────────────────────────

describe('parseGeminiOutput', () => {
  const validPayload: AIResponse = {
    intent: 'crowd',
    reply: 'It is very busy in the East wing.',
    targetCoords: [90, 5, 0],
    isLive: true,
  };

  it('parses a valid JSON string into a ChatResponseBody', () => {
    const result = parseGeminiOutput(JSON.stringify(validPayload), 'crowd');
    expect(result).toEqual(validPayload);
  });

  it('strips markdown code fences before parsing', () => {
    const fenced = '```json\n' + JSON.stringify(validPayload) + '\n```';
    expect(parseGeminiOutput(fenced, 'crowd').intent).toBe('crowd');
  });

  it('falls back to localFallback if JSON is malformed', () => {
    const result = parseGeminiOutput('NOT_JSON', 'where is gate');
    expect(result.intent).toBe('navigation'); // localFallback for "gate"
  });

  it('falls back if intent is not a valid ChatIntent', () => {
    const bad = JSON.stringify({ intent: 'unknown', reply: 'hi', targetCoords: [0, 0, 0] });
    const result = parseGeminiOutput(bad, 'solar');
    expect(result.intent).toBe('sustainability'); // localFallback for "solar"
  });

  it('falls back if targetCoords is not a 3-number array', () => {
    const bad = JSON.stringify({ intent: 'crowd', reply: 'hi', targetCoords: [1, 2] });
    expect(parseGeminiOutput(bad, 'crowd').intent).toBe('crowd'); // still crowd from localFallback
  });

  it('caps reply at 800 characters', () => {
    const long = { ...validPayload, reply: 'x'.repeat(900) };
    const result = parseGeminiOutput(JSON.stringify(long), 'crowd');
    expect(result.reply.length).toBe(800);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST handler (integration)
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/chat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    // Ensure no API key by default → exercises the local fallback path
    delete process.env.GEMINI_API_KEY;
  });

  it('returns 400 for malformed (non-parseable) JSON body', async () => {
    await POST(mockRequest(null, /* malformed */ true));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Invalid JSON body' }),
      expect.objectContaining({ status: 400 }),
    );
  });

  it('returns 400 for a missing message field', async () => {
    await POST(mockRequest({}));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.any(String) }),
      expect.objectContaining({ status: 400 }),
    );
  });

  it('returns 400 for a non-string message', async () => {
    await POST(mockRequest({ message: 123 }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Message must be a string' }),
      expect.objectContaining({ status: 400 }),
    );
  });

  it('returns 400 when message is whitespace-only', async () => {
    await POST(mockRequest({ message: '   ' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.any(String) }),
      expect.objectContaining({ status: 400 }),
    );
  });

  it('returns 400 when message consists entirely of injection chars', async () => {
    await POST(mockRequest({ message: '<<<{{{>>>' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Message is empty after sanitization' }),
      expect.objectContaining({ status: 400 }),
    );
  });

  it('uses localFallback and returns 200 when GEMINI_API_KEY is not set', async () => {
    await POST(mockRequest({ message: 'where is gate A' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({
        intent: 'navigation',
        reply: expect.any(String),
        targetCoords: [0, 5, 90],
      }),
      expect.objectContaining({ status: 200 }),
    );
  });

  it('uses localFallback and returns 200 when GEMINI_API_KEY is empty string', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.clearAllMocks(); // clear any calls recorded by prior tests
    await POST(mockRequest({ message: 'crowd density' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'crowd' }),
      expect.objectContaining({ status: 200 }),
    );
  });

  it('falls back gracefully when Gemini fetch throws a network error', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-api-key-12345');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    await POST(mockRequest({ message: 'solar energy' }));

    // Should silently catch the error and use localFallback instead
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'sustainability' }),
      expect.objectContaining({ status: 200 }),
    );
  });

  it('falls back gracefully when Gemini returns a non-OK HTTP status', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-api-key-12345');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));

    await POST(mockRequest({ message: 'wheelchair access' }));

    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'accessibility' }),
      expect.objectContaining({ status: 200 }),
    );
  });

  it('includes security headers in the 200 response', async () => {
    await POST(mockRequest({ message: 'show me directions' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        headers: expect.objectContaining({
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        }),
      }),
    );
  });

  it('sanitizes HTML injection chars in the message before processing', async () => {
    // <script>alert</script> → 'scriptalertscript' → no keyword match → navigation default
    await POST(mockRequest({ message: '<script>alert</script>' }));
    expect(jsonSpy()).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'navigation' }),
      expect.objectContaining({ status: 200 }),
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET handler
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/chat', () => {
  it('returns 405 Method Not Allowed', () => {
    GET();
    expect(jsonSpy()).toHaveBeenCalledWith(
      { error: 'Method not allowed' },
      { status: 405 },
    );
  });
});

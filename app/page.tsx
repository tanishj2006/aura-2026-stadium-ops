'use client';

/**
 * Dashboard — Split-screen: AI chat (left) + 3D stadium canvas (right)
 * @module app/page
 */

import dynamic from 'next/dynamic';

import { useCallback, useState } from 'react';

import { ChatPanel } from '@/components/chat/ChatPanel';

import { generateId } from '@/lib/utils';
import type { AIResponse, ChatMessage } from '@/types';

// ─── Dynamic import prevents Three.js from running during SSR ─────────────────

const StadiumCanvas = dynamic(
  () => import('@/components/three/StadiumCanvas').then((m) => ({ default: m.StadiumCanvas })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-[#06060f]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <p className="text-xs text-white/25 animate-pulse">Initialising 3D stadium…</p>
        </div>
      </div>
    ),
  },
);

// ─── Constants ────────────────────────────────────────────────────────────────

/** Default camera look-at — south entrance/navigation zone */
const DEFAULT_TARGET: [number, number, number] = [0, 0, 60];

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Main Dashboard component that renders the split-screen interface.
 * Left side: AI Assistant chat panel
 * Right side: 3D interactive stadium canvas
 * @returns {JSX.Element} The rendered dashboard page
 */
export default function DashboardPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [targetCoords, setTargetCoords] = useState<[number, number, number]>(DEFAULT_TARGET);
  const [activeIntent, setActiveIntent] = useState<AIResponse['intent'] | null>(null);

  /**
   * Handles sending a user message to the AI backend and updating the UI
   * with optimistic UI updates and error handling.
   *
   * @param {string} message - The user's input string
   */
  const handleSend = useCallback(async (message: string) => {
    // Optimistic: append user message immediately
    setMessages((prev) => [...prev, { id: generateId('msg'), role: 'user', content: message }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (!res.ok) throw new Error('Non-OK response');

      const data = (await res.json()) as AIResponse;

      setMessages((prev) => [
        ...prev,
        {
          id: generateId('msg'),
          role: 'assistant',
          content: data.reply,
          intent: data.intent,
          isLive: data.isLive,
        },
      ]);
      setTargetCoords(data.targetCoords);
      setActiveIntent(data.intent);
    } catch {
      // Generic error — never expose internals
      setMessages((prev) => [
        ...prev,
        {
          id: generateId('msg'),
          role: 'assistant',
          content: 'Connection error. Please try again in a moment.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <>
      {/* Skip link for keyboard users */}
      <a
        href="#stadium-canvas"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-indigo-600 focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Skip to 3D stadium view
      </a>

      <main className="flex h-screen w-full overflow-hidden bg-[#06060f]">
        {/* ── Left: Chat panel ──────────────────────────────────────────── */}
        <section className="flex w-[380px] shrink-0 flex-col" aria-label="Aura AI assistant chat">
          <ChatPanel
            messages={messages}
            isLoading={isLoading}
            onSend={handleSend}
            className="h-full border-r border-white/[0.07] bg-[#0b0b18]"
          />
        </section>

        {/* ── Right: 3D Stadium canvas ──────────────────────────────────── */}
        <section
          id="stadium-canvas"
          className="relative flex-1 overflow-hidden"
          aria-label="3D stadium visualization"
        >
          <StadiumCanvas targetCoords={targetCoords} />

          {/* HUD — top-right overlay */}
          <div
            className="pointer-events-none absolute right-4 top-4 flex flex-col items-end gap-2"
            aria-hidden="true"
          >
            {/* Active intent badge */}
            {activeIntent && (
              <div className="glass-panel px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300 animate-fade-in">
                {activeIntent}
              </div>
            )}
            {/* Coords readout */}
            <div className="glass-panel px-3 py-2 font-mono text-xs">
              <span className="text-white/25">target </span>
              <span className="text-indigo-300">
                [{targetCoords.map((v) => v.toFixed(0)).join(', ')}]
              </span>
            </div>
            {/* Controls hint */}
            <div className="glass-panel px-3 py-1.5 text-[10px] text-white/30">
              Drag · Scroll · Rotate
            </div>
          </div>

          {/* HUD — bottom-left: zone legend */}
          <div
            className="pointer-events-none absolute bottom-4 left-4 flex flex-col gap-1.5"
            aria-hidden="true"
          >
            {(
              [
                { label: 'Navigation', coord: 'z > 0', color: 'bg-sky-400' },
                { label: 'Crowd', coord: 'x < 0', color: 'bg-amber-400' },
                { label: 'Accessibility', coord: 'x > 0', color: 'bg-emerald-400' },
                { label: 'Sustainability', coord: 'z < 0', color: 'bg-green-400' },
              ] as const
            ).map(({ label, color }) => (
              <div key={label} className="glass-panel flex items-center gap-2 px-3 py-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
                <span className="text-[10px] text-white/40">{label}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

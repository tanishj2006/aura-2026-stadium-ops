'use client';

/**
 * ChatPanel — WCAG 2.1 AA accessible chat interface
 * @module components/chat/ChatPanel
 */

import { useEffect, useRef, useState } from 'react';

import { Loader2, Send } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { ChatIntent, ChatMessage } from '@/types';

// ─── Intent display metadata ──────────────────────────────────────────────────

const INTENT_META: Record<ChatIntent, { label: string; className: string }> = {
  navigation: {
    label: '🧭 Navigation',
    className: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
  },
  crowd: {
    label: '👥 Crowd Density',
    className: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
  },
  accessibility: {
    label: '♿ Accessibility',
    className: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  },
  sustainability: {
    label: '🌱 Sustainability',
    className: 'text-green-300 bg-green-400/10 border-green-400/20',
  },
};

const QUICK_PROMPTS = [
  'Where is Gate A entrance?',
  'How busy is the East Wing?',
  'Find accessible routes',
  'Stadium energy stats',
] as const;

// ─── Props ────────────────────────────────────────────────────────────────────

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSend: (message: string) => void;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ChatPanel({ messages, isLoading, onSend, className }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isEmpty = messages.length === 0 && !isLoading;

  /** Scroll log to bottom whenever messages or loading state changes */
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isLoading]);

  /** Auto-grow textarea up to 96px */
  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  };

  const submitMessage = () => {
    const trimmed = input.trim();
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    // Return focus to input after React re-renders
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');
  const isLive = lastAssistantMessage?.isLive;

  return (
    <div className={cn('flex flex-col h-full w-full', className)}>
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10 shrink-0">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
        <h1 className="text-sm font-semibold text-white/90 tracking-wide">Aura Assistant</h1>
        <div className="ml-auto flex items-center gap-2">
          {lastAssistantMessage && (
            <span
              className={cn(
                'text-[9px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider',
                isLive
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
              )}
            >
              {isLive ? 'System: Live Gemini 1.5' : 'System: Local Fallback Mode'}
            </span>
          )}
          <span className="text-[10px] font-medium text-white/25 uppercase tracking-widest">
            FIFA WC 2026
          </span>
        </div>
      </header>

      {/* ── Message log ────────────────────────────────────────────────── */}
      {/*
        role="log" implies aria-live="polite" + aria-atomic="false"
        aria-relevant="additions" ensures only new messages are announced
      */}
      <div
        ref={scrollContainerRef}
        role="log"
        aria-label="Chat conversation with Aura Assistant"
        aria-live="polite"
        aria-atomic="false"
        aria-relevant="additions"
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {/* Empty state with quick prompts */}
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full gap-5 text-center">
            <div
              className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-3xl select-none"
              aria-hidden="true"
            >
              🏟️
            </div>
            <p className="text-white/40 text-xs leading-relaxed max-w-[210px]">
              Ask about navigation, crowd levels, accessibility, or sustainability
            </p>
            <nav aria-label="Quick prompts" className="flex flex-col gap-2 w-full">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className={cn(
                    'text-xs text-left px-3 py-2.5 rounded-xl',
                    'border border-white/8 bg-white/[0.03] hover:bg-white/[0.07]',
                    'text-white/50 hover:text-white/80 transition-all duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                  )}
                >
                  {prompt}
                </button>
              ))}
            </nav>
          </div>
        )}

        {/* Message bubbles */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex flex-col gap-1.5 animate-fade-in',
              msg.role === 'user' ? 'items-end' : 'items-start',
            )}
          >
            {/* Screen-reader only sender label */}
            <span className="sr-only">{msg.role === 'user' ? 'You' : 'Aura Assistant'}:</span>

            {/* Intent badge — assistant only */}
            {msg.role === 'assistant' && msg.intent && (
              <span
                className={cn(
                  'inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                  INTENT_META[msg.intent].className,
                )}
                aria-label={`Intent: ${INTENT_META[msg.intent].label}`}
              >
                {INTENT_META[msg.intent].label}
              </span>
            )}

            {/* Bubble */}
            <div
              className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm shadow-lg shadow-indigo-900/30'
                  : 'bg-white/[0.06] text-white/85 rounded-tl-sm border border-white/10',
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div
            role="status"
            aria-label="Aura Assistant is typing a response"
            aria-busy="true"
            aria-live="polite"
            className="flex items-start animate-fade-in"
          >
            <div className="flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="w-1.5 h-1.5 rounded-full bg-white/35 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Input form ─────────────────────────────────────────────────── */}
      <div className="shrink-0 p-4 border-t border-white/10">
        {/* Error role="alert" would be inserted here for API errors if needed */}
        <form
          onSubmit={handleFormSubmit}
          aria-label="Send a message to Aura Assistant"
          className={cn(
            'flex items-center gap-2 rounded-2xl p-3 transition-colors duration-200',
            'bg-white/[0.04] border border-white/10',
            'focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:bg-white/[0.06]',
          )}
        >
          {/* Visually hidden label — associates with textarea via htmlFor */}
          <label htmlFor="aura-chat-input" className="sr-only">
            Message Aura Assistant (press Enter to send, Shift+Enter for new line)
          </label>

          <textarea
            ref={textareaRef}
            id="aura-chat-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              adjustTextareaHeight();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask about the stadium…"
            rows={1}
            maxLength={500}
            disabled={isLoading}
            aria-disabled={isLoading}
            aria-multiline="true"
            className={cn(
              'flex-1 bg-transparent text-sm text-white placeholder-white/25 resize-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0',
              'min-h-[24px] py-1 my-auto transition-opacity',
              isLoading && 'opacity-50 cursor-not-allowed',
            )}
          />

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label={isLoading ? 'Sending message…' : 'Send message'}
            className={cn(
              'shrink-0 w-8 h-8 rounded-xl flex items-center justify-center',
              'bg-indigo-600 text-white transition-all duration-150',
              'hover:bg-indigo-500 active:scale-95',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent',
              'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-indigo-600',
            )}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </form>

        <p className="text-[10px] text-white/20 mt-1.5 text-right select-none" aria-hidden="true">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

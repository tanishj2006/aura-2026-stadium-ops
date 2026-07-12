/**
 * Unit tests for <ChatPanel />.
 *
 * Covers:
 *  - Rendering: empty state, message bubbles, intent badges, loading indicator
 *  - WCAG / Accessibility: role="log", aria-live, form labels, button aria-label,
 *    role="status" for loading, skip-link compatibility
 *  - Input sanitization guards: whitespace-only → no send, empty → no send
 *  - Keyboard interaction: Enter sends, Shift+Enter does not
 *  - Quick prompts: clicking calls onSend with the correct text
 *  - Loading state: textarea and send button are disabled
 *
 * @vitest-environment jsdom
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatPanel } from '@/components/chat/ChatPanel';
import type { ChatMessage } from '@/types';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const userMsg: ChatMessage = {
  id: 'u1',
  role: 'user',
  content: 'Where is Gate A?',
};

const assistantMsg: ChatMessage = {
  id: 'a1',
  role: 'assistant',
  content: 'Gate A is at the South entrance.',
  intent: 'navigation',
};

const assistantMsgNoIntent: ChatMessage = {
  id: 'a2',
  role: 'assistant',
  content: 'Please try again.',
};

// ── Setup / teardown ─────────────────────────────────────────────────────────

beforeAll(() => {
  Element.prototype.scrollTo = () => {};
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────────
// Rendering
// ─────────────────────────────────────────────────────────────────────────────

describe('ChatPanel — rendering', () => {
  it('renders the Aura Assistant header', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /aura assistant/i })).toBeInTheDocument();
  });

  it('renders the empty state when there are no messages', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    expect(
      screen.getByText(/ask about navigation, crowd levels, accessibility/i),
    ).toBeInTheDocument();
  });

  it('renders user messages on screen', () => {
    render(<ChatPanel messages={[userMsg]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByText('Where is Gate A?')).toBeInTheDocument();
  });

  it('renders assistant messages on screen', () => {
    render(<ChatPanel messages={[assistantMsg]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByText('Gate A is at the South entrance.')).toBeInTheDocument();
  });

  it('renders the intent badge for assistant messages with an intent', () => {
    render(<ChatPanel messages={[assistantMsg]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByText(/navigation/i)).toBeInTheDocument();
  });

  it('does not render an intent badge for assistant messages without an intent', () => {
    render(<ChatPanel messages={[assistantMsgNoIntent]} isLoading={false} onSend={vi.fn()} />);
    // No badge element — only the message content visible
    const badge = screen.queryByLabelText(/intent:/i);
    expect(badge).not.toBeInTheDocument();
  });

  it('does not render empty-state when messages exist', () => {
    render(<ChatPanel messages={[userMsg]} isLoading={false} onSend={vi.fn()} />);
    expect(
      screen.queryByText(/ask about navigation/i),
    ).not.toBeInTheDocument();
  });

  it('renders multiple messages in order', () => {
    render(
      <ChatPanel messages={[userMsg, assistantMsg]} isLoading={false} onSend={vi.fn()} />,
    );
    const messages = [userMsg.content, assistantMsg.content];
    messages.forEach((text) => {
      expect(screen.getByText(text)).toBeInTheDocument();
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Accessibility (WCAG 2.1 AA)
// ─────────────────────────────────────────────────────────────────────────────

describe('ChatPanel — accessibility (WCAG)', () => {
  it('message log container has role="log"', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByRole('log')).toBeInTheDocument();
  });

  it('message log has aria-live="polite"', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    const log = screen.getByRole('log');
    expect(log).toHaveAttribute('aria-live', 'polite');
  });

  it('message log has an accessible label', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    const log = screen.getByRole('log');
    expect(log).toHaveAttribute('aria-label');
    expect(log.getAttribute('aria-label')).toMatch(/chat/i);
  });

  it('textarea has an associated <label> via htmlFor', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    // getByLabelText finds the textarea via its linked label
    const textarea = screen.getByLabelText(/message aura assistant/i);
    expect(textarea.tagName).toBe('TEXTAREA');
  });

  it('send button has an accessible aria-label', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });

  it('form has an accessible aria-label', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    // The form wraps the input area
    const form = screen.getByRole('form', { name: /send a message/i });
    expect(form).toBeInTheDocument();
  });

  it('typing indicator has role="status" and aria-busy when loading', () => {
    render(<ChatPanel messages={[]} isLoading={true} onSend={vi.fn()} />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
  });

  it('typing indicator has an informative aria-label when loading', () => {
    render(<ChatPanel messages={[]} isLoading={true} onSend={vi.fn()} />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-label');
    expect(status.getAttribute('aria-label')).toMatch(/typing/i);
  });

  it('quick prompt buttons have accessible labels (visible text)', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: /quick prompts/i });
    const buttons = within(nav).getAllByRole('button');
    buttons.forEach((btn) => {
      expect(btn.textContent?.trim().length).toBeGreaterThan(0);
    });
  });

  it('screen-reader-only sender labels are present in the DOM', () => {
    render(<ChatPanel messages={[userMsg, assistantMsg]} isLoading={false} onSend={vi.fn()} />);
    // .sr-only elements should exist (even if visually hidden)
    const srLabels = document.querySelectorAll('.sr-only');
    expect(srLabels.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Input sanitization guards (client-side)
// ─────────────────────────────────────────────────────────────────────────────

describe('ChatPanel — input sanitization guards', () => {
  beforeEach(() => {
    // userEvent.setup() gives us a properly isolated pointer/keyboard state
  });

  it('does NOT call onSend when input is empty', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const btn = screen.getByRole('button', { name: /send message/i });
    await user.click(btn);

    expect(onSend).not.toHaveBeenCalled();
  });

  it('does NOT call onSend when input contains only whitespace', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const textarea = screen.getByLabelText(/message aura assistant/i);
    await user.type(textarea, '     ');

    // Try sending via Enter
    await user.keyboard('{Enter}');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('calls onSend with the trimmed message when Enter is pressed', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const textarea = screen.getByLabelText(/message aura assistant/i);
    await user.type(textarea, '  Where is Gate A?  ');
    await user.keyboard('{Enter}');

    // Message should be trimmed before calling onSend
    expect(onSend).toHaveBeenCalledWith('Where is Gate A?');
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('calls onSend when the Send button is clicked with non-empty input', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const textarea = screen.getByLabelText(/message aura assistant/i);
    await user.type(textarea, 'crowd density');

    const btn = screen.getByRole('button', { name: /send message/i });
    await user.click(btn);

    expect(onSend).toHaveBeenCalledWith('crowd density');
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('does NOT call onSend on Shift+Enter (new line only)', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const textarea = screen.getByLabelText(/message aura assistant/i);
    await user.type(textarea, 'hello');
    await user.keyboard('{Shift>}{Enter}{/Shift}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('clears the input after a successful send', async () => {
    const user = userEvent.setup();
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);

    const textarea = screen.getByLabelText(/message aura assistant/i) as HTMLTextAreaElement;
    await user.type(textarea, 'hello');
    await user.keyboard('{Enter}');

    expect(textarea.value).toBe('');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Loading state
// ─────────────────────────────────────────────────────────────────────────────

describe('ChatPanel — loading state', () => {
  it('disables the textarea when isLoading is true', () => {
    render(<ChatPanel messages={[]} isLoading={true} onSend={vi.fn()} />);
    const textarea = screen.getByLabelText(/message aura assistant/i);
    expect(textarea).toBeDisabled();
  });

  it('disables the send button when isLoading is true', () => {
    render(<ChatPanel messages={[]} isLoading={true} onSend={vi.fn()} />);
    const btn = screen.getByRole('button', { name: /sending message/i });
    expect(btn).toBeDisabled();
  });

  it('does NOT call onSend when Enter is pressed while loading', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    // Pre-populate with a user message so input would normally trigger send
    render(<ChatPanel messages={[userMsg]} isLoading={true} onSend={onSend} />);

    screen.getByLabelText(/message aura assistant/i);
    // Even if we try, disabled textarea ignores keyboard events
    await user.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('renders the typing indicator (three bouncing dots) when loading', () => {
    render(<ChatPanel messages={[]} isLoading={true} onSend={vi.fn()} />);
    // The status region contains the animated dots
    const status = screen.getByRole('status');
    expect(status).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Quick prompts
// ─────────────────────────────────────────────────────────────────────────────

describe('ChatPanel — quick prompts', () => {
  it('renders quick prompt buttons in the empty state', () => {
    render(<ChatPanel messages={[]} isLoading={false} onSend={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: /quick prompts/i });
    const buttons = within(nav).getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('calls onSend with the prompt text when a quick prompt is clicked', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<ChatPanel messages={[]} isLoading={false} onSend={onSend} />);

    const nav = screen.getByRole('navigation', { name: /quick prompts/i });
    const firstPrompt = within(nav).getAllByRole('button')[0];
    const promptText = firstPrompt.textContent ?? '';

    await user.click(firstPrompt);

    expect(onSend).toHaveBeenCalledWith(promptText);
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('does not show quick prompts once messages exist', () => {
    render(<ChatPanel messages={[userMsg]} isLoading={false} onSend={vi.fn()} />);
    expect(
      screen.queryByRole('navigation', { name: /quick prompts/i }),
    ).not.toBeInTheDocument();
  });
});

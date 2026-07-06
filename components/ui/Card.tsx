/**
 * Card — Glassmorphism panel container
 * @module components/ui/Card
 */

import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4',
        'shadow-[0_0_0_1px_rgba(255,255,255,0.05)] transition-shadow hover:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: CardProps) {
  return (
    <div className={cn('mb-3 flex items-center justify-between gap-2', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: CardProps) {
  return (
    <h3 className={cn('text-sm font-semibold text-white/90 tracking-tight', className)} {...props}>
      {children}
    </h3>
  );
}

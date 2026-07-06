/**
 * Badge — Compact status/severity badge
 * @module components/ui/Badge
 */

import { cn } from '@/lib/utils';
import type { Variant } from '@/types';

interface BadgeProps {
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  secondary: 'bg-white/10 text-white/70 border-white/20',
  ghost: 'bg-transparent text-white/50 border-white/10',
  danger: 'bg-red-500/15 text-red-300 border-red-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export function Badge({ variant = 'secondary', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

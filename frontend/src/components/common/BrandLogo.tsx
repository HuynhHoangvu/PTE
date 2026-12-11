import React from 'react';
import { clsx } from 'clsx';
import { BookOpenCheck } from 'lucide-react';

interface BrandLogoProps {
  theme?: 'light' | 'dark' | 'yellow';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}

export function BrandLogo({
  theme = 'light',
  size = 'md',
  showSubtitle = false,
  className,
}: BrandLogoProps) {
  const iconSizes = {
    sm: 'w-7 h-7 text-xs rounded-lg',
    md: 'w-9 h-9 text-sm rounded-xl',
    lg: 'w-11 h-11 text-base rounded-2xl',
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  const isDark = theme === 'dark';
  const isYellow = theme === 'yellow';

  return (
    <div className={clsx('inline-flex items-center gap-2.5 select-none', className)}>
      {/* Icon Emblem */}
      <div
        className={clsx(
          'flex items-center justify-center font-black tracking-tighter flex-shrink-0',
          iconSizes[size],
          isYellow
            ? 'bg-brand-ink text-brand-gold-bright'
            : 'bg-brand-gold-soft text-brand-orange-deep'
        )}
      >
        <BookOpenCheck size={size === "lg" ? 28 : size === "md" ? 24 : 19} aria-hidden="true" />
      </div>

      {/* Brand Text */}
      <div className="leading-none flex flex-col justify-center">
        <div
          className={clsx(
            'font-display font-black tracking-tight flex items-center gap-1',
            textSizes[size],
            isDark ? 'text-white' : 'text-gray-900'
          )}
        >
          <span>PTE</span>
          <span className={clsx(isDark ? 'text-brand-gold-bright' : 'text-brand-gold')}>Study</span>
        </div>
        {showSubtitle && (
          <span
            className={clsx(
              'text-[10px] font-bold tracking-wider uppercase mt-0.5',
              isDark ? 'text-amber-300/80' : 'text-gray-400'
            )}
          >
            PTE Academic
          </span>
        )}
      </div>
    </div>
  );
}

import React from 'react';
import clsx from 'clsx';

const VARIANT_CLASSES = {
  neutral: 'bg-paper text-ink-soft border border-line',
  mint: 'bg-mint text-forest border border-forest/15',
  dark: 'bg-ink text-white border border-ink',
  warn: 'bg-warn text-warn-text border border-warn-text/15',
  danger: 'bg-danger/10 text-danger border border-danger/20',
};

/**
 * Compact uppercase pill chip used above headings and on metadata tags.
 * @param {object} props
 * @param {'neutral'|'mint'|'dark'|'warn'|'danger'} [props.variant='neutral']
 */
export default function Pill({ variant = 'neutral', className = '', children, ...rest }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

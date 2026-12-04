import React from 'react';
import clsx from 'clsx';

/**
 * Pulsing loading placeholder matching the rounded card and text system.
 * @param {object} props
 * @param {'card'|'text'|'circle'} [props.variant='card']
 * @param {number} [props.lines=3] - Number of text bars when variant is 'text'.
 */
export default function Skeleton({ variant = 'card', lines = 3, className = '' }) {
  if (variant === 'circle') {
    return (
      <div
        aria-hidden="true"
        className={clsx('animate-pulse rounded-full bg-line/80 w-10 h-10', className)}
      />
    );
  }

  if (variant === 'text') {
    return (
      <div aria-hidden="true" className={clsx('space-y-2.5', className)}>
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={clsx(
              'animate-pulse h-3.5 rounded-full bg-line/80',
              idx === lines - 1 ? 'w-2/3' : 'w-full'
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={clsx(
        'animate-pulse rounded-3xl bg-surface border border-line p-5 md:p-6 space-y-4',
        className
      )}
    >
      <div className="h-4 w-24 rounded-full bg-line/80" />
      <div className="h-6 w-3/4 rounded-full bg-line/80" />
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded-full bg-line/70" />
        <div className="h-3.5 w-5/6 rounded-full bg-line/70" />
      </div>
    </div>
  );
}

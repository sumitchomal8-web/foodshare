import React from 'react';
import clsx from 'clsx';
import Pill from './Pill';

/**
 * Consistent editorial header with optional Pill, heading, description, and right actions.
 * @param {object} props
 * @param {string} [props.pill]
 * @param {'neutral'|'mint'|'dark'|'warn'|'danger'} [props.pillVariant='mint']
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {'h1'|'h2'|'h3'} [props.as='h2'] - Use 'h1' for the main page title.
 * @param {React.ReactNode} [props.actions]
 */
export default function SectionHeader({
  pill,
  pillVariant = 'mint',
  title,
  description,
  as: Heading = 'h2',
  actions,
  className = '',
}) {
  const headingClass =
    Heading === 'h1'
      ? 'text-3xl md:text-5xl font-extrabold tracking-tight text-ink leading-tight'
      : 'text-3xl md:text-5xl font-bold tracking-tight text-ink leading-tight';

  return (
    <div
      className={clsx(
        'flex flex-col sm:flex-row sm:items-end justify-between gap-4',
        className
      )}
    >
      <div className="space-y-3 max-w-2xl">
        {pill && <Pill variant={pillVariant}>{pill}</Pill>}
        <Heading className={headingClass}>{title}</Heading>
        {description && (
          <p className="text-base text-ink-soft leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 flex-shrink-0">{actions}</div>}
    </div>
  );
}

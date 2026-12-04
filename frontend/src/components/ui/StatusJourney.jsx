import React from 'react';
import clsx from 'clsx';
import { Check } from 'lucide-react';
import StatusBadge from './StatusBadge';

const STEPS = [
  { key: 'AVAILABLE', label: 'Available' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PICKED_UP', label: 'Picked up' },
  { key: 'DISTRIBUTED', label: 'Distributed' },
  { key: 'COMPLETED', label: 'Completed' },
];

/**
 * 5-step donation lifecycle stepper (horizontal on desktop, vertical on mobile).
 * Renders a single muted terminal indicator for CANCELLED and EXPIRED statuses.
 * @param {object} props
 * @param {string} props.status - Current backend donation status.
 */
export default function StatusJourney({ status, className = '' }) {
  if (status === 'CANCELLED' || status === 'EXPIRED') {
    return (
      <div
        className={clsx(
          'flex items-center gap-3 rounded-2xl bg-paper border border-line px-4 py-3 text-xs text-ink-soft',
          className
        )}
      >
        <StatusBadge status={status} />
        <span>
          {status === 'CANCELLED'
            ? 'This listing was cancelled before pickup.'
            : 'This listing passed its expiry window without being claimed.'}
        </span>
      </div>
    );
  }

  const activeIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );

  return (
    <ol
      aria-label="Donation status progress"
      className={clsx('flex flex-col md:grid md:grid-cols-5 gap-3 md:gap-2', className)}
    >
      {STEPS.map((step, idx) => {
        const isDone = idx < activeIndex || (status === 'COMPLETED' && idx === activeIndex);
        const isCurrent = idx === activeIndex && status !== 'COMPLETED';

        return (
          <li
            key={step.key}
            aria-current={isCurrent ? 'step' : undefined}
            className="flex md:flex-col items-center md:items-start gap-3 md:gap-2"
          >
            <div className="flex items-center w-auto md:w-full gap-2">
              <span
                className={clsx(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition',
                  isDone && 'bg-forest text-white',
                  isCurrent && 'bg-mint text-forest ring-2 ring-forest',
                  !isDone && !isCurrent && 'bg-paper text-ink-soft border border-line'
                )}
              >
                {isDone ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : `0${idx + 1}`}
              </span>
              {idx < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className={clsx(
                    'hidden md:block h-0.5 flex-1 rounded-full',
                    idx < activeIndex ? 'bg-forest' : 'bg-line'
                  )}
                />
              )}
            </div>
            <span
              className={clsx(
                'text-xs font-semibold',
                isDone || isCurrent ? 'text-ink' : 'text-ink-soft'
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

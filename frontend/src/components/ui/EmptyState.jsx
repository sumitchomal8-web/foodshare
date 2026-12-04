import React from 'react';
import clsx from 'clsx';
import Card from './Card';

/**
 * Consistent empty state panel with icon slot, message, and optional CTA action.
 * @param {object} props
 * @param {React.ElementType} [props.icon] - Lucide icon component.
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {React.ReactNode} [props.action]
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <Card className={clsx('text-center py-12 px-6 flex flex-col items-center', className)}>
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-mint/60 text-forest flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {description && (
        <p className="text-sm text-ink-soft mt-1.5 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

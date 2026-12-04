import React, { cloneElement, isValidElement, useId } from 'react';
import clsx from 'clsx';

export const formInputClass =
  'w-full min-h-[44px] px-3.5 py-2.5 bg-surface text-ink placeholder:text-ink-soft/60 border border-line rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-forest focus:border-forest disabled:bg-paper disabled:text-ink-soft';

/**
 * Accessible form field wrapper providing label, hint text, and danger error message.
 * @param {object} props
 * @param {string} [props.id]
 * @param {string} props.label
 * @param {string} [props.hint]
 * @param {string} [props.error]
 * @param {boolean} [props.required=false]
 * @param {React.ReactNode} [props.children] - Input/select/textarea element; falls back to a standard <input>.
 */
export default function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  className = '',
  children,
  ...inputProps
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const renderedControl = isValidElement(children) ? (
    cloneElement(children, {
      id: children.props.id || fieldId,
      'aria-describedby': children.props['aria-describedby'] || describedBy,
      'aria-invalid': Boolean(error) || children.props['aria-invalid'] || undefined,
      className: clsx(
        formInputClass,
        error && 'border-danger focus:ring-danger focus:border-danger',
        children.props.className
      ),
    })
  ) : (
    <input
      id={fieldId}
      required={required}
      aria-describedby={describedBy}
      aria-invalid={Boolean(error) || undefined}
      className={clsx(
        formInputClass,
        error && 'border-danger focus:ring-danger focus:border-danger'
      )}
      {...inputProps}
    />
  );

  return (
    <div className={clsx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-bold text-ink tracking-wide">
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      {renderedControl}
      {hint && (
        <p id={hintId} className="text-xs text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

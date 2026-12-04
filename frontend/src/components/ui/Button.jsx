import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary: 'bg-ink text-white hover:bg-forest border border-transparent',
  secondary: 'bg-mint text-ink hover:bg-mint/80 border border-forest/15',
  ghost: 'bg-surface text-ink border border-line hover:bg-paper',
  danger: 'bg-danger text-white hover:bg-danger/90 border border-transparent',
};

const SIZE_CLASSES = {
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-7 py-3 text-base',
};

/**
 * Pill-shaped interactive button or link.
 * @param {object} props
 * @param {'primary'|'secondary'|'ghost'|'danger'} [props.variant='primary']
 * @param {'md'|'lg'} [props.size='md']
 * @param {boolean} [props.loading=false] - Shows spinner and disables clicks.
 * @param {boolean} [props.disabled=false]
 * @param {React.ElementType} [props.as='button'] - Element or Router Link component.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  as: Component = 'button',
  className = '',
  type,
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;
  const isNativeButton = Component === 'button';

  return (
    <Component
      type={isNativeButton ? type || 'button' : undefined}
      disabled={isNativeButton ? isDisabled : undefined}
      aria-disabled={!isNativeButton && isDisabled ? true : undefined}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-150',
        'active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
        isDisabled && 'opacity-50 pointer-events-none active:scale-100',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" aria-hidden="true" />}
      {children}
    </Component>
  );
}

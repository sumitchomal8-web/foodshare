import React from 'react';
import clsx from 'clsx';

const VARIANT_CLASSES = {
  plain: 'bg-surface text-ink border border-line',
  mint: 'bg-mint text-ink border border-forest/15',
  dark: 'bg-ink text-white border border-ink',
};

/**
 * Rounded editorial container card.
 * @param {object} props
 * @param {'plain'|'mint'|'dark'} [props.variant='plain']
 * @param {boolean} [props.hover=false] - Enables subtle lift and shadow on hover.
 * @param {boolean} [props.padding=true] - Applies standard responsive card padding.
 * @param {React.ElementType} [props.as='div']
 */
export default function Card({
  variant = 'plain',
  hover = false,
  padding = true,
  as: Component = 'div',
  className = '',
  children,
  ...rest
}) {
  return (
    <Component
      className={clsx(
        'rounded-3xl',
        padding && 'p-5 md:p-6',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.plain,
        hover && 'transition duration-200 hover:shadow-lg hover:-translate-y-0.5',
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

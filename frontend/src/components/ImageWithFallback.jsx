import React, { useState } from 'react';
import clsx from 'clsx';
import { Utensils } from 'lucide-react';

/**
 * Image slot with lazy loading option and graceful tinted icon fallback when missing/broken.
 * @param {object} props
 * @param {string} props.src - Image URL or public path.
 * @param {string} props.alt - Meaningful accessible alt text.
 * @param {string} [props.aspectClass='aspect-[16/10]']
 * @param {boolean} [props.lazy=true]
 * @param {string} [props.fallbackBg='bg-mint/40 text-forest']
 * @param {React.ElementType} [props.fallbackIcon]
 */
export default function ImageWithFallback({
  src,
  alt,
  aspectClass = 'aspect-[16/10]',
  lazy = true,
  fallbackBg = 'bg-mint/40 text-forest',
  fallbackIcon: FallbackIcon = Utensils,
  className = '',
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={clsx(
          'w-full rounded-2xl flex items-center justify-center overflow-hidden',
          aspectClass,
          fallbackBg,
          className
        )}
      >
        <FallbackIcon className="w-10 h-10 opacity-75" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      onError={() => setFailed(true)}
      className={clsx(
        'w-full rounded-2xl object-cover bg-paper',
        aspectClass,
        className
      )}
    />
  );
}

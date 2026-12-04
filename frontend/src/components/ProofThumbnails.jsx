import React from 'react';

export default function ProofThumbnails({ donation, size = 'md' }) {
  const photos = [
    { url: donation.food_image_url, label: 'Food' },
    { url: donation.pickup_image_url, label: 'Pickup' },
    { url: donation.delivery_image_url, label: 'Drop' },
  ].filter((p) => Boolean(p.url));

  if (photos.length === 0) {
    return size === 'sm' ? <span className="text-xs text-ink-soft">—</span> : null;
  }

  const dims = size === 'sm' ? 'h-10 w-10 rounded-xl' : 'h-14 w-14 rounded-2xl';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {photos.map(({ url, label }) => (
        <a
          key={label}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title={`${label} photo`}
          className="text-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
        >
          <img
            src={url}
            alt={`${label} proof photo`}
            loading="lazy"
            className={`${dims} object-cover border border-line`}
          />
          {size !== 'sm' && (
            <span className="block text-[10px] font-medium text-ink-soft mt-1">{label}</span>
          )}
        </a>
      ))}
    </div>
  );
}

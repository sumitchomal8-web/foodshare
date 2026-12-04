import React from 'react';
import clsx from 'clsx';

const STATUS_MAP = {
  AVAILABLE: { classes: 'bg-mint text-forest', label: 'Available' },
  ACCEPTED: { classes: 'bg-[#E3EEFF] text-[#1D4E89]', label: 'Accepted' },
  PICKED_UP: { classes: 'bg-warn text-warn-text', label: 'Picked up' },
  DISTRIBUTED: { classes: 'bg-[#EADDFF] text-[#4B2A8A]', label: 'Distributed' },
  COMPLETED: { classes: 'bg-ink text-white', label: 'Completed' },
  CANCELLED: { classes: 'bg-[#ECECE8] text-[#5C5C55]', label: 'Cancelled' },
  EXPIRED: { classes: 'bg-[#ECECE8] text-[#5C5C55]', label: 'Expired' },
  FLAGGED: { classes: 'bg-danger text-white', label: 'Flagged' },

  // NGO verification statuses
  VERIFIED: { classes: 'bg-mint text-forest', label: 'Verified' },
  PENDING: { classes: 'bg-warn text-warn-text', label: 'Pending review' },
  REJECTED: { classes: 'bg-danger text-white', label: 'Rejected' },
};

/**
 * Unified status pill for donation lifecycle, flagged items, and NGO verification.
 * @param {object} props
 * @param {string} props.status - Backend status enum string or 'FLAGGED'.
 */
export default function StatusBadge({ status, className = '' }) {
  const entry = STATUS_MAP[status] || {
    classes: 'bg-[#ECECE8] text-[#5C5C55]',
    label: status || 'Unknown',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-tight whitespace-nowrap',
        entry.classes,
        className
      )}
    >
      {entry.label}
    </span>
  );
}

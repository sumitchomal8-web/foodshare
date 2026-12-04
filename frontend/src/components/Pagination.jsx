import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui';

/**
 * Keyboard-accessible pagination bar for list views.
 * @param {object} props
 * @param {number} props.page - 1-based current page number.
 * @param {number} props.limit - Items per page.
 * @param {number} props.total - Total matching items from API.
 * @param {(nextPage: number) => void} props.onPageChange
 * @param {boolean} [props.disabled=false]
 */
export default function Pagination({
  page,
  limit,
  total,
  onPageChange,
  disabled = false,
}) {
  if (!total || total <= limit) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-line"
    >
      <p className="text-xs font-semibold text-ink-soft" aria-live="polite">
        Page {page} of {totalPages} ({total} total)
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="md"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || isFirst}
          aria-label="Previous page"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>

        <Button
          variant="ghost"
          size="md"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || isLast}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

export type PaginationBarProps = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  disabled?: boolean;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
};

function pageSequence(current: number, totalPages: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const items: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) items.push('ellipsis-left');
  for (let i = start; i <= end; i += 1) items.push(i);
  if (end < totalPages - 1) items.push('ellipsis-right');
  items.push(totalPages);
  return items;
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  disabled = false,
  itemLabel = 'items',
  onPageChange,
  onLimitChange,
}: PaginationBarProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const from = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const to = Math.min(total, safePage * limit);
  const pages = pageSequence(safePage, safeTotalPages);

  return (
    <nav className="pg-bar" aria-label={`${itemLabel} pagination`}>
      <div className="pg-summary">
        <span>
          {total === 0 ? `0 ${itemLabel}` : `Showing ${from}–${to} of ${total} ${itemLabel}`}
        </span>
        {onLimitChange && (
          <label className="pg-size">
            <span>Rows:</span>
            <select
              value={limit}
              disabled={disabled}
              aria-label={`Rows per page for ${itemLabel}`}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        )}
      </div>
      <div className="pg-controls">
        <button
          type="button"
          className="pg-btn"
          disabled={disabled || safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} /> Previous
        </button>
        <div className="pg-pages">
          {pages.map((entry) =>
            typeof entry === 'string' ? (
              <span key={entry} className="pg-ellipsis" aria-hidden="true">…</span>
            ) : (
              <button
                key={entry}
                type="button"
                className={'pg-page' + (entry === safePage ? ' is-current' : '')}
                aria-current={entry === safePage ? 'page' : undefined}
                disabled={disabled}
                onClick={() => onPageChange(entry)}
              >
                {entry}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          className="pg-btn"
          disabled={disabled || safePage >= safeTotalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}

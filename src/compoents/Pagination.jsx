import React from "react";

const getPageNumbers = (page, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (page <= 4) {
    return [1, 2, 3, 4, 5, "...", totalPages];
  }

  if (page >= totalPages - 3) {
    return [1, "...", ...Array.from({ length: 5 }, (_, index) => totalPages - 4 + index)];
  }

  return [1, "...", page - 1, page, page + 1, "...", totalPages];
};

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pageNumbers = getPageNumbers(page, totalPages);
  const buttonClass =
    "min-w-9 px-3 py-1.5 border rounded-lg text-sm transition disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 px-4 sm:px-6 py-4 border-t border-gray-100">
      <span className="text-sm text-gray-600">
        Page {page} of {totalPages}
      </span>
      <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          className={`${buttonClass} border-gray-300 hover:bg-gray-50`}
        >
          Previous
        </button>
        {pageNumbers.map((pageNumber, index) =>
          pageNumber === "..." ? (
            <span key={`ellipsis-${index}`} className="px-2 text-gray-500" aria-hidden="true">
              ...
            </span>
          ) : (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              aria-current={pageNumber === page ? "page" : undefined}
              aria-label={`Go to page ${pageNumber}`}
              className={`${buttonClass} ${
                pageNumber === page
                  ? "border-[#0D877F] bg-[#0D877F] text-white"
                  : "border-gray-300 hover:bg-gray-50"
              }`}
            >
              {pageNumber}
            </button>
          )
        )}
        <button
          type="button"
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
          className={`${buttonClass} border-gray-300 hover:bg-gray-50`}
        >
          Next
        </button>
      </nav>
    </div>
  );
}

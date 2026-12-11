import React from 'react';

interface PaginationProps {
  isCompact?: boolean;
  total: number;
  initialPage?: number;
  onChange?: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  isCompact = false,
  total,
  initialPage = 1,
  onChange
}) => {
  const [currentPage, setCurrentPage] = React.useState(initialPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    onChange?.(page);
  };

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = isCompact ? 5 : 7;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(total, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
      pages.push(
        <button
          key={1}
          onClick={() => handlePageChange(1)}
          className="rounded-md hover:bg-gray-200 text-black"
        >
          1
        </button>
      );
      if (startPage > 2) {
        pages.push(<span key="start-ellipsis" className="px-2 text-black">...</span>);
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`px-3 py-1 rounded-md ${
            currentPage === i
              ? 'bg-[#4F378A] text-white'
              : 'hover:bg-gray-200 text-black'
          } ${isCompact ? 'text-sm' : 'text-base'}`}
        >
          {i}
        </button>
      );
    }

    if (endPage < total) {
      if (endPage < total - 1) {
        pages.push(<span key="end-ellipsis" className="px-2 text-black">...</span>);
      }
      pages.push(
        <button
          key={total}
          onClick={() => handlePageChange(total)}
          className="px-3 py-1 rounded-md hover:bg-gray-200 text-black"
        >
          {total}
        </button>
      );
    }

    return pages;
  };

  return (
    <div className={`flex items-center justify-center gap-1 ${isCompact ? 'text-sm' : 'text-base'}`}>
      {renderPageNumbers()}
    </div>
  );
};
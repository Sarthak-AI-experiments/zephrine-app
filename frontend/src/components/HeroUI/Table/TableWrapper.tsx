
'use client';

import React, { useEffect } from 'react';
import FullTable, { SortDescriptor } from './FullTable';
import { useNavigationState } from '@/lib/hooks/useNavigationState';
import { Selection } from '@heroui/react';

function TableWrapper<T extends { name: any; id: string | number }>(props: {
  data: T[];
  columns: {
    name: string;
    uid: string;
    sortable?: boolean;
  }[];
  renderCell: (item: T, columnKey: React.Key) => React.ReactNode;
  onSelectionChange?: (keys: Selection) => void;
  onRowsPerPageChange?: (rowsPerPage: number) => void;
  onSearchChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  searchValue?: string;
  searchPlaceholder?: string;
  statusOptions?: { name: string; uid: string }[];
  onStatusFilterChange?: (filter: Selection) => void;
  initialVisibleColumns?: string[];
  allowSelection?: boolean;
  allowSearch?: boolean;
  allowStatusFilter?: boolean;
  allowColumnSelection?: boolean;
  addNewButton?: {
    label: string;
    onClick: () => void;
  };
  maxTableHeight?: number;
  onPageChange?: (page: number) => void;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  onRowAction?: (key: React.Key) => void;
  onSortChange?: (sortDescriptor: SortDescriptor) => void;
  isLoading?: boolean;
  customEmptyContent?: React.ReactNode | string;
}) {
  const { addNewButton, ...restProps } = props;
  const { isNavigating, startNavigation, stopNavigation } = useNavigationState();
  
  useEffect(() => {
    return () => {
      stopNavigation();
    };
  }, [stopNavigation]);

  const handleAddNewClick = () => {
    if (addNewButton?.onClick) {
      startNavigation();
      addNewButton.onClick();
    }
  };

  const modifiedAddNewButton = addNewButton
    ? {
        ...addNewButton,
        onClick: handleAddNewClick,
      }
    : undefined;

    console.log({...restProps})
    console.log(isNavigating)

  return (
    <FullTable<T>
      {...props}
      addNewButton={modifiedAddNewButton}
    />
  );
}

export default TableWrapper;
export type { SortDescriptor };
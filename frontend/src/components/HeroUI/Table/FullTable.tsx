import React, { SVGProps, useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Input,
  Button,
  DropdownTrigger,
  Dropdown,
  DropdownMenu,
  DropdownItem,
  Pagination,
  Selection,
  SortDescriptor
} from "@heroui/react";
import { SearchIcon, ChevronDownIcon } from "@/components/icons";
import Image from 'next/image';
import { exportAllRecipes } from '@/lib/api/backend/export_all_recipes/recipeExport';
import CustomSpinner from "../Spinner/Spinner";
import { showErrorToast, showSuccessToast } from "../Toast";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export type { SortDescriptor };

export function capitalize(str: string) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
}

type FullTableProps<T> = {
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
};

export default function FullTable<T extends {
  name: any; id: string | number
}>({
  data,
  columns,
  renderCell,
  onSelectionChange,
  onRowsPerPageChange,
  onSearchChange,
  onSearch,
  searchValue,
  searchPlaceholder = "Search...",
  statusOptions = [],
  onStatusFilterChange,
  initialVisibleColumns,
  allowSelection = true,
  allowSearch = true,
  allowStatusFilter = true,
  addNewButton,
  maxTableHeight,
  onPageChange,
  currentPage = 1,
  totalPages = 1,
  onRowAction,
  onSortChange,
  isLoading = false,
  customEmptyContent
}: FullTableProps<T>) {
  const [filterValue, setFilterValue] = React.useState(searchValue || "");
  const [selectedKeys, setSelectedKeys] = React.useState<Selection>(new Set([]));
  const [visibleColumns,] = React.useState<Selection>(
    new Set(initialVisibleColumns || columns.map(col => col.uid))
  );
  const [statusFilter, setStatusFilter] = React.useState<Selection>("all");
  const [, setRowsPerPage] = React.useState(6);
  const [page, setPage] = React.useState(currentPage);
  const [isNavigating, setIsNavigating] = useState(false);
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "",
    direction: "descending"
  });

  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const navigatingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleExportAll = async () => {
    setIsExporting(true);
    try {
      await exportAllRecipes();
      showSuccessToast("Success", 'Recipes exported successfully');
    } catch (error) {
      showErrorToast("Error!", 'Failed to export recipes');
      console.error(error)
    } finally {
      setIsExporting(false);
      setShowExportConfirm(false);
    }
  };

  const renderExportConfirmModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold mb-4 text-[#4F378A]">Confirm Export</h3>
        <p className="text-gray-600 mb-4">Are you sure you want to export all recipes?</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="bordered"
            className="border-2 border-gray-300 text-[#4F378B]" onPress={() => setShowExportConfirm(false)}
          >
            Cancel
          </Button>
          <Button
            // className="px-4 py-2 bg-[#4F378A] text-white rounded-md hover:bg-[#402B6B] transition-all"
            onPress={handleExportAll}
            variant="solid"
            color="secondary"
            className="bg-[#4F378A]"
          >
            Confirm
          </Button>
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage]);

  useEffect(() => {
    if (searchValue !== undefined) {
      setFilterValue(searchValue);
    }
  }, [searchValue]);

  const handlePageChange = useCallback((page: number) => {
    setPage(page);
    onPageChange?.(page);
  }, [onPageChange]);

  const handleSelectionChange = (keys: Selection) => {
    setSelectedKeys(keys);
    onSelectionChange?.(keys);
  };

  const handleRowsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(e.target.value);
    setRowsPerPage(value);
    onPageChange?.(1);
    onRowsPerPageChange?.(value);
  };

  const onSearchChangeHandler = (value: string) => {
    setFilterValue(value);
    onSearchChange?.(value);
    onSearch?.(value);
  };

  const handleSearchChange = (value: string) => {
    setFilterValue(value);
    onPageChange?.(1);
    onSearchChange?.(value);
  };

  const handleStatusFilterChange = (keys: Selection) => {
    setStatusFilter(keys);
    onStatusFilterChange?.(keys);
  };

  const handleSortChange = (descriptor: SortDescriptor) => {
    setSortDescriptor(descriptor);
    onSortChange?.(descriptor);
  };

  const topContent = useMemo(() => {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center mb-0">
          <div className="flex items-center">
            {allowSearch && (
              <Input
                isClearable
                className="w-full sm:max-w-[20rem] top-[-0.93rem] text-gray-600"
                placeholder={searchPlaceholder}
                startContent={<SearchIcon className="text-default-300" />}
                value={filterValue}
                onClear={() => onSearchChangeHandler("")}
                onValueChange={onSearchChangeHandler}
              />
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-3">
              {allowStatusFilter && statusOptions.length > 0 && (
                <Dropdown>
                  <DropdownTrigger className="hidden sm:flex">
                    <Button endContent={<ChevronDownIcon className="text-small" />} variant="flat">
                      Status
                    </Button>
                  </DropdownTrigger>
                  <DropdownMenu
                    disallowEmptySelection
                    aria-label="Table Columns"
                    closeOnSelect={false}
                    selectedKeys={statusFilter}
                    selectionMode="multiple"
                    onSelectionChange={handleStatusFilterChange}
                  >
                    {statusOptions.map((status) => (
                      <DropdownItem key={status.uid} className="capitalize">
                        {capitalize(status.name)}
                      </DropdownItem>
                    ))}
                  </DropdownMenu>
                </Dropdown>
              )}
              <Button
                variant="bordered"
                className="border-2 border-gray-300 text-[#4F378B]"
                onPress={() => setShowExportConfirm(true)}
                disabled={isExporting}
                startContent={<Image src="/images/new_users/startContent.svg" alt="Export" width={20} height={20} />}
              >
                {isExporting ? 'Exporting...' : 'Export All Results'}
              </Button>

              {showExportConfirm && renderExportConfirmModal()}

              {addNewButton && (
                <>
                  {isNavigating && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                      <CustomSpinner />
                    </div>
                  )}
                  <Button
                    color="primary"
                    onPress={() => {
                      setIsNavigating(true);
                      
                      if (navigatingTimeoutRef.current) {
                        clearTimeout(navigatingTimeoutRef.current);
                      }
                      
                      navigatingTimeoutRef.current = setTimeout(() => {
                        setIsNavigating(false);
                      }, 2000); 
                      
                      addNewButton.onClick();
                    }}
                    className="bg-[#4F378A] text-white hover:bg-[#402B6B]"
                  >
                    {addNewButton.label}
                  </Button>
                </>
              )}
            </div>
            <div className="flex items-center ">
              <label className="text-default-400 text-small mr-2 space-x-2 cursor-pointer">
                Rows per page:
              </label>
              <select
                className="bg-transparent outline-none text-default-400 cursor-pointer text-small focus:outline-none  hover:bg-purple-100 transition-all rounded-lg py-1 px-1"
                onChange={handleRowsPerPageChange}
              >
                <option value="6">6</option>
                <option value="10">10</option>
                <option value="15">15</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  }, [
    filterValue,
    statusFilter,
    allowSearch,
    allowStatusFilter,
    statusOptions,
    addNewButton,
    handleRowsPerPageChange,
    handleSearchChange,
    handleStatusFilterChange,
    searchPlaceholder
  ]);

  const bottomContent = useMemo(() => {
    return (
      <div className="flex justify-center px-2">
        <Pagination
          isCompact
          showControls
          color="secondary"
          page={page}
          total={totalPages}
          onChange={handlePageChange}
        />
      </div>
    );
  }, [page, totalPages, handlePageChange]);

  const headerColumns = useMemo(() => {
    if (visibleColumns === "all") return columns;
    return columns.filter((column) => Array.from(visibleColumns).includes(column.uid));
  }, [visibleColumns, columns]);

  const filteredData = useMemo(() => {
    let filteredData = [...data];

    if (filterValue) {
      filteredData = filteredData.filter((item) =>
        item.name?.toLowerCase().includes(filterValue.toLowerCase())
      );
    }

    return filteredData;
  }, [data, filterValue]);

  useEffect(() => {
    return () => {
      if (navigatingTimeoutRef.current) {
        clearTimeout(navigatingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <Table
      className="cursor-pointer"
      isHeaderSticky
      aria-label="Table with custom cells, pagination and sorting"
      bottomContent={bottomContent}
      bottomContentPlacement="outside"
      classNames={{
        wrapper: `max-h-[${maxTableHeight}]`,
      }}
      selectedKeys={selectedKeys}
      selectionMode={allowSelection ? "multiple" : "none"}
      topContent={topContent}
      topContentPlacement="outside"
      onSelectionChange={handleSelectionChange}
      onRowAction={onRowAction}
      sortDescriptor={sortDescriptor}
      onSortChange={handleSortChange}
    >
      <TableHeader columns={headerColumns}>
        {(column) => (
          <TableColumn
            key={column.uid}
            align={column.uid === "actions" ? "center" : "start"}
            allowsSorting={column.sortable === true}
            style={{ width: column.uid === 'name' ? '10rem' : column.uid === 'created_at' ? '100px' : column.uid === 'last_edited_at' ? '100px' : column.uid === 'actions' ? '0.1rem' : '150px' }}
          >
            {column.name}
          </TableColumn>
        )}
      </TableHeader>
      <TableBody
        emptyContent={customEmptyContent || <CustomSpinner />}
        items={filteredData}
        loadingContent={<CustomSpinner />}
        loadingState={isLoading ? "loading" : "idle"}
      >
        {(item) => (
          <TableRow key={item.id} className="hover:bg-gray-50">
            {(columnKey) => {
              return (
                <TableCell>
                  {renderCell(item, columnKey)}
                </TableCell>
              );
            }}
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

import React from 'react';
import { 
  Table as HeroTable, 
  TableHeader, 
  TableColumn, 
  TableBody, 
  TableRow, 
  TableCell,
  TableProps as HeroTableProps
} from "@heroui/react";
import { twMerge } from 'tailwind-merge';

export interface TableColumnDef {
  key: string;
  label: string;
  className?: string;
}

export interface TableProps<T extends Record<string, string | number | boolean | null | undefined>> extends Omit<HeroTableProps, 'children'> {
  columns: TableColumnDef[];
  data: T[];
  renderCell?: (item: T, columnKey: string) => React.ReactNode;
  className?: string;
  variant?: 'default' | 'bordered' | 'striped';
  handleRowClick?: (row: T) => void;
}

export function Table<T extends Record<string, string | number | boolean | null | undefined>>({
  columns,
  data,
  renderCell,
  className,
  variant = 'default',
  // handleRowClick,
  ...rest
}: TableProps<T>) {
  const defaultRenderCell = (item: T, columnKey: string) => {
    const value = item[columnKey];
    return value !== undefined && value !== null 
      ? String(value) 
      : '-';
  };

  const cellRenderer = renderCell || defaultRenderCell;

  return (
    <HeroTable 
      aria-label="Table"
      className={twMerge(
        'w-full',
        variant === 'striped' && 'divide-y',
        className
      )}
      {...rest}
    >
      <TableHeader columns={columns}>
        {(column) => (
          <TableColumn 
            key={column.key} 
            className={column.className}
          >
            {column.label}
          </TableColumn>
        )}
      </TableHeader>
      <TableBody items={data}>
        {(item) => (
         <TableRow 
         key={String(item.id || JSON.stringify(item))}>
            {(columnKey) => (
              <TableCell key={String(columnKey)}>
                {cellRenderer(item, String(columnKey))}
              </TableCell>
            )}
          </TableRow>
        )}
      </TableBody>
    </HeroTable>
  );
};

Table.displayName = 'Table';

export { 
  TableHeader, 
  TableColumn, 
  TableBody, 
  TableRow, 
  TableCell 
} from "@heroui/react";



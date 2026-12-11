import { Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Progress, SortDescriptor } from "@heroui/react";
import Image from "next/image";
import { useState, useMemo } from "react";
import { formatCurrencyNoDecimals } from "@/utils/formatters";

interface ProgressTableProps {
  data?: Array<{
    id: string;
    ticker: string;
    model: string;
    accuracy: number;
    modelValue: number;
    buyAndHoldValue: number;
  }>;
  onRowClick?: (row: { id: string; ticker: string; model: string }) => void;

}

export const ProgressTable: React.FC<ProgressTableProps> = ({ data = defaultData, onRowClick}) => {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "",
    direction: "ascending"
  });

  const handleSortChange = (descriptor: SortDescriptor) => {
    setSortDescriptor(descriptor);
  };

  const sortedData = useMemo(() => {
    const sorted = [...data];
    if (sortDescriptor.column) {
      const key = sortDescriptor.column.toString();
      sorted.sort((a, b) => {
        let valA = a[key as keyof typeof a];
        let valB = b[key as keyof typeof b];
        if (typeof valA === "number" && typeof valB === "number") {
          return sortDescriptor.direction === "ascending" ? valA - valB : valB - valA;
        } else {
          valA = String(valA);
          valB = String(valB);
          return sortDescriptor.direction === "ascending"
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        }
      });
    }
    return sorted;
  }, [data, sortDescriptor]);

  const columns = [
    { uid: "ticker", name: "TICKER", sortable: true, width: "5%" },
    { uid: "model", name: "AI MODEL", sortable: true, width: "5%" },
    { uid: "accuracy", name: "ACCURACY", sortable: true, width: "5%" },
    { uid: "buyAndHoldValue", name: "BUY AND HOLD ENDING VALUE", sortable: true, width: "5%" },
    { uid: "modelValue", name: "AI MODEL ENDING VALUE", sortable: true, width: "5%" }
  ];

  return (
    <Table
      aria-label="Table with progress bar"
      sortDescriptor={sortDescriptor}
      onSortChange={handleSortChange}
    >
      <TableHeader columns={columns}>
        {(column) => (
          <TableColumn key={column.uid} allowsSorting={column.sortable} style={{ width: column.width }}>
            {column.name}
          </TableColumn>
        )}
      </TableHeader>
      <TableBody>
        {sortedData.map((row) => (
          <TableRow
            key={row.id}
            className={`text-black cursor-pointer ${hoveredRow === row.id ? "bg-gray-100 rounded-sm" : ""}`}
            onMouseEnter={() => setHoveredRow(row.id)}
            onMouseLeave={() => setHoveredRow(null)}
            onClick={() => onRowClick && onRowClick(row)}
          >
            <TableCell className="text-black">{row.ticker}</TableCell>
            <TableCell className="text-black">{row.model}</TableCell>
            <TableCell className="text-black pr-12">
              <Progress
                aria-label={`${row.ticker} accuracy`}
                color="secondary"
                showValueLabel={true}
                size="md"
                value={row.accuracy}
              />
            </TableCell>
            
            <TableCell className="text-black">
              {formatCurrencyNoDecimals(row.buyAndHoldValue)}
            </TableCell>

            <TableCell className="text-black" >
              <div className="flex items-center">
              <span
                style={{
                  display: "inline-block",
                  backgroundColor:
                  row.modelValue === row.buyAndHoldValue
                    ? "rgb(229 231 235)"
                    : row.modelValue > row.buyAndHoldValue
                    ? "rgba(135, 215, 184, 0.29)"
                    : "#F8ECEA",
                  padding: "0px 10px",
                  borderRadius: "8px",
                  lineHeight: "2rem",
                  height: "2rem"
                }}
              >
                {formatCurrencyNoDecimals(row.modelValue)}
              </span>
              {hoveredRow === row.id && (
                  <div className="ml-[3rem]" style={{ position: "absolute", top: "0.5rem", right: "1rem" }}>
                    <Image
                      src="/images/summary_progresstable/topright.svg"
                      alt="Details"
                      width={16}
                      height={16}
                    />
                  </div>
                )}

              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

const defaultData = [
  {
    id: "1",
    ticker: "AAPL",
    model: "LSTM",
    accuracy: 85,
    modelValue: 150000,
    buyAndHoldValue: 120000
  },
  {
    id: "2",
    ticker: "GOOGL",
    model: "Random Forest",
    accuracy: 78,
    modelValue: 180000,
    buyAndHoldValue: 165000
  },
  {
    id: "3",
    ticker: "MSFT",
    model: "XGBoost",
    accuracy: 92,
    modelValue: 200000,
    buyAndHoldValue: 175000
  },
  {
    id: "4",
    ticker: "AMZN",
    model: "Neural Network",
    accuracy: 88,
    modelValue: 165000,
    buyAndHoldValue: 145000
  }
];

export const ProgressTableExample = () => {
  const exampleData = [
    { id: "1", ticker: "AAPL", model: "LSTM", accuracy: 85, modelValue: 150000, buyAndHoldValue: 120000 },
    { id: "2", ticker: "GOOGL", model: "Random Forest", accuracy: 78, modelValue: 180000, buyAndHoldValue: 165000 },
    { id: "3", ticker: "MSFT", model: "XGBoost", accuracy: 92, modelValue: 200000, buyAndHoldValue: 175000 },
    { id: "4", ticker: "AMZN", model: "Neural Network", accuracy: 88, modelValue: 165000, buyAndHoldValue: 145000 }
  ];

  return <ProgressTable data={exampleData} />;
};

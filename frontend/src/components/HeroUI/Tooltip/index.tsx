import React, { useState, ReactElement } from "react";
import { Tooltip, TooltipProps } from "@heroui/react";
export interface TooltipItem {
  title?: string;
  description: React.ReactNode;
}

export interface CustomTooltipProps
  extends Omit<TooltipProps, "content" | "children" | "open" | "onOpenChange"> {
  items: TooltipItem[];
  children: ReactElement;
}

export const CustomTooltip: React.FC<CustomTooltipProps> = ({
  items,
  children,
  showArrow = true,
  placement = "top",
  classNames,
  ...restTooltipProps
}) => {
  const [open, setOpen] = useState(false);
  const [manuallyClosed, setManuallyClosed] = useState(false);

  const handleOpen = () => {
    if (!manuallyClosed) setOpen(true);
  };
  const handleMouseLeave = () => {
    setManuallyClosed(false);
    setOpen(false);
  };

  return (
    <Tooltip
      showArrow={showArrow}
      placement={placement}
      open={open}
      onOpenChange={(next) => setOpen(next)}
      classNames={{
        base: [
          ...(classNames?.base || []),
          "before:bg-neutral-400 dark:before:bg-white",
        ],
        content: [
          ...(classNames?.content || []),
          "p-4 shadow-xl rounded-lg",
          "text-gray-900 bg-white dark:bg-neutral-800",
          "max-w-xs whitespace-normal",
        ],
      }}
      content={
        <div className="flex flex-col space-y-4">
          {items.map((item, idx) => (
            <div key={idx} className="flex flex-col space-y-1">
              {item.title && (
                <h5 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {item.title}
                </h5>
              )}
              {typeof item.description === "string" ? (
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {item.description}
                </p>
              ) : (
                <div className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {item.description}
                </div>
              )}
            </div>
          ))}
        </div>
      }
      {...restTooltipProps}
    >
      <span
        onMouseEnter={handleOpen}
        onFocus={handleOpen}
        onMouseLeave={handleMouseLeave}
        onBlur={handleMouseLeave}
        className="inline-block"
      >
        {children}
      </span>
    </Tooltip>
  );
};

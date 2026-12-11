import { Select as HeroSelect, SelectProps as HeroSelectProps, SelectItem as HeroSelectItem } from "@heroui/react";
import { forwardRef } from "react";
import { twMerge } from "tailwind-merge";

export interface SelectProps extends Omit<HeroSelectProps, "ref"> {
  label?: string;
  size?: "sm" | "md" | "lg";
  color?: "default" | "primary" | "secondary" | "success" | "warning" | "danger";
  variant?: "flat" | "bordered" | "underlined" | "faded";
  className?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>((props, ref) => {
  const {
    label,
    size = "md",
    color = "default",
    variant = "flat",
    className = "",
    ...rest
  } = props;

  return (
    <HeroSelect
      ref={ref}
      label={label}
      size={size}
      color={color}
      variant={variant}
      classNames={{
        trigger: twMerge("text-foreground h-12 bg-gray-100 rounded-lg group-data-[has-label=true]:pt-5", className),
        value: "text-gray-600",
        label: "text-lg text-gray-500 pointer-events-none",
      }}
      {...rest}
    >
    </HeroSelect>
  );
});

Select.displayName = 'Select';

export const SelectItem = HeroSelectItem;

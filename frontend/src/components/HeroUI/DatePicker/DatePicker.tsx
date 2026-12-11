import { DatePicker as HeroDatePicker } from "@heroui/react";
import { forwardRef } from "react";
import { twMerge } from "tailwind-merge";
import { DateValue } from "@internationalized/date";
import Image from "next/image";

export interface DatePickerProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  color?: "default" | "primary" | "secondary" | "success" | "warning" | "danger";
  variant?: "flat" | "bordered" | "underlined" | "faded";
  className?: string;
  value?: DateValue | null;
  defaultValue?: DateValue;
  disableAnimation?: boolean;
  showMonthAndYearPickers?: boolean;
  isInvalid?: boolean;
  errorMessage?: string | null;
  onChange?: (date: DateValue | null) => void;
  onBlur?: () => void;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>((props, ref) => {
  const {
    label,
    size = "md",
    color = "default",
    // variant = "flat",
    className = "",
    value,
    defaultValue,
    disableAnimation,
    showMonthAndYearPickers,
    isInvalid,
    errorMessage,
    onChange,
    onBlur,
    ...rest
  } = props;


  
  const effectiveVariant = isInvalid ? "bordered" : "flat";

  return (
    <HeroDatePicker
      ref={ref}
      label={label}
      size={size}
      color={color}
      variant={effectiveVariant}
      value={value}
      defaultValue={defaultValue}
      disableAnimation={disableAnimation}
      showMonthAndYearPickers={showMonthAndYearPickers}
      isInvalid={isInvalid}
      errorMessage={errorMessage}
      onChange={onChange}
      onBlur={onBlur}
      dateInputClassNames={{
        label: "text-[15px] text-gray-700",  
        inputWrapper: "mt-1",
      }}
      selectorIcon={
        <Image
          src="/images/sidebar/Calendar.svg"
          alt="Calendar"
          width={20}
          height={20}
        />
      }
      classNames={{
        input: twMerge("text-black", className),
        // timeInputLabel: twMerge("text-sm text-gray-500 mt-2"),
        // timeInputLabel: "text-xl text-gray-500 font-medium mt-2",
        // errorMessage: isInvalid
        //   ? "text-sm text-red-500 mt-1 bg-transparent"
        //   : "text-sm text-red-500 mt-1 bg-transparent",
        // segment: isInvalid
        //   ? "border border-red-500 focus:border-red-500"
        //   : "bg-gray-100 !border-0 !focus:border-none",
        // base: "!border-0 !focus:border-0",
        // selectorButton: "!border-0",

      }}
      {...rest}
    />
  );
});

DatePicker.displayName = "DatePicker";

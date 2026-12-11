import { Input as HeroInput, InputProps as HeroInputProps } from "@heroui/react";
import { forwardRef } from "react";
import { twMerge } from "tailwind-merge";

export interface InputProps extends Omit<HeroInputProps, "ref"> {
  label?: string;
  size?: "sm" | "md" | "lg";
  color?: "default" | "primary" | "secondary" | "success" | "warning" | "danger";
  variant?: "flat" | "bordered" | "underlined" | "faded";
  className?: string;
  isInvalid?: boolean;
  errorMessage?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>((props, ref) => {
  const {
    label,
    size = "md",
    color = "default",
    variant = "bordered",
    className = "bg-gray-100",
    isInvalid = false,
    errorMessage,
    ...rest
  } = props;

  return (
    <HeroInput
      ref={ref}
      label={label}
      size={size}
      color={color}

      variant={variant}
      isInvalid={isInvalid}
      errorMessage={errorMessage}
      classNames={{
        input: twMerge("text-black", className),
        label: "text-lg text-gray-500 mt-2",
        errorMessage: "text-sm text-red-500 mt-1",
        inputWrapper: `bg-gray-100 ${isInvalid ? "" : "border-none"}`
      }}
      {...rest}
    />
  );
});

Input.displayName = 'Input';
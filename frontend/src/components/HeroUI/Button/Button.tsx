import React from 'react';
import { Button as HeroButton, ButtonProps as HeroButtonProps, ButtonGroup as HeroButtonGroup, ButtonGroupProps as HeroButtonGroupProps } from "@heroui/react";

export interface ButtonProps extends Omit<HeroButtonProps, 'children'> {
  children: React.ReactNode;
}

export interface ButtonGroupProps extends Omit<HeroButtonGroupProps, 'children'> {
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  color = 'primary', 
  ...rest 
}) => {
  return (
    <HeroButton color={color} {...rest}>
      {children}
    </HeroButton>
  );
};

export const ButtonGroup: React.FC<ButtonGroupProps> = ({ 
  children, 
  ...rest 
}) => {
  return (
    <HeroButtonGroup {...rest}>
      {children}
    </HeroButtonGroup>
  );
};

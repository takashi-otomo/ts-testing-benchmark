import React from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: "background-color: #2563eb; color: white;",
  secondary: "background-color: #6b7280; color: white;",
  danger: "background-color: #dc2626; color: white;",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "padding: 4px 8px; font-size: 12px;",
  md: "padding: 8px 16px; font-size: 14px;",
  lg: "padding: 12px 24px; font-size: 16px;",
};

export function Button({
  label,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  onClick,
}: ButtonProps) {
  const style = [variantStyles[variant], sizeStyles[size]].join(" ");

  return (
    <button
      style={{ ...Object.fromEntries(style.split(";").filter(Boolean).map((s) => s.trim().split(": "))) }}
      disabled={disabled || loading}
      aria-disabled={disabled || loading}
      aria-busy={loading}
      onClick={onClick}
      data-variant={variant}
      data-size={size}
      data-testid="button"
    >
      {loading ? "Loading..." : label}
    </button>
  );
}

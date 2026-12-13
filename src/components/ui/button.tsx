"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "gold" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#0B1F3A] text-white hover:bg-[#132D52] border border-[#0B1F3A]",
  gold:
    "bg-[#C9A24B] text-[#0B1F3A] font-semibold hover:bg-[#B8913A] border border-[#C9A24B]",
  outline:
    "bg-white text-[#0B1F3A] border border-[#D4CAB7] hover:bg-[#F5F1E8]",
  ghost:
    "bg-transparent text-[#0B1F3A] hover:bg-[#EDE6D8] border border-transparent",
  danger:
    "bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-[#B91C1C]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-md gap-1.5",
  md: "h-9 px-4 text-sm rounded-md gap-2",
  lg: "h-11 px-5 text-sm rounded-md gap-2",
  icon: "h-9 w-9 rounded-md justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B] focus-visible:ring-offset-1",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";

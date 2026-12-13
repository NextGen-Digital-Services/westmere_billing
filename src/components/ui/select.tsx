"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold uppercase tracking-wide text-[#475569]"
          >
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          className={cn(
            "w-full h-9 px-3 rounded-md bg-white border border-[#D4CAB7] text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C9A24B] focus:border-[#C9A24B] disabled:bg-[#F5F1E8]",
            error && "border-[#B91C1C]",
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";

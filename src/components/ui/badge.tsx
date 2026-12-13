import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "navy"
  | "gold"
  | "neutral"
  | "success"
  | "warning"
  | "danger";

const TONE_MAP: Record<BadgeTone, string> = {
  navy: "bg-[#0B1F3A] text-white border-[#0B1F3A]",
  gold: "bg-[#F7F0DE] text-[#8A6719] border-[#E4CE96]",
  neutral: "bg-[#F3EFE6] text-[#475569] border-[#DFD6C5]",
  success: "bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]",
  warning: "bg-[#FEF7EC] text-[#B45309] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border whitespace-nowrap",
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

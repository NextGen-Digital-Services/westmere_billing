import * as React from "react";
import { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center border border-dashed border-[#D4CAB7] rounded-lg bg-[#FCFBF8]">
      <div className="w-11 h-11 rounded-full bg-[#F7F0DE] text-[#0B1F3A] flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-[#0B1F3A]">{title}</h3>
      <p className="text-sm text-[#5B6472] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

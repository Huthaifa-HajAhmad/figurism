import type { LucideIcon } from "lucide-react";

export function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
      <Icon className="w-3.5 h-3.5 text-[#0D7377]" />
      <span>{children}</span>
    </span>
  );
}

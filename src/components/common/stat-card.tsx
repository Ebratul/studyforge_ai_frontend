import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, tone = "violet" }: { label: string; value: React.ReactNode; hint?: string; icon: LucideIcon; tone?: "violet" | "green" | "amber" | "blue" }) {
  const tones = { violet: "tone-violet", green: "tone-green", amber: "tone-amber", blue: "tone-sky" } as const;
  return (
    <div className={cn("tone-tile flex items-start justify-between gap-3 rounded-2xl border bg-card p-5 shadow-card", tones[tone])}>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1.5 text-3xl font-semibold tracking-tight">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <span className="tone-bubble inline-flex size-11 shrink-0 items-center justify-center rounded-2xl"><Icon className="size-5" aria-hidden /></span>
    </div>
  );
}

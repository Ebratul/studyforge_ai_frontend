"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { NAV_ICONS } from "./nav-icons";
import type { NavSection } from "./nav-config";
import { useT } from "@/lib/i18n/client";

export function SidebarNav({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav aria-label={t("Primary")} className="flex flex-col gap-1">
      {sections.map((section, idx) => (
        <div key={section.id} className="flex flex-col gap-1">
          {idx > 0 && <div className="dashed-divider-sidebar my-2" aria-hidden />}
          <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">{t(section.label)}</p>
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = NAV_ICONS[item.icon];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-sidebar-ring",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_3px_0_0_var(--brand-highlight)]"
                        : "text-sidebar-foreground/90 hover:translate-x-0.5 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className={cn("size-4.5 shrink-0", active ? "text-brand-highlight" : "text-sidebar-muted group-hover:text-sidebar-foreground")} aria-hidden />
                    <span className="flex-1 truncate">{t(item.label)}</span>
                    {item.status === "planned" && (
                      <Badge variant="outline" className="h-5 rounded-full border-sidebar-border px-1.5 text-[10px] font-medium text-sidebar-muted" title={t("Not built yet — planned for Part {part}", { part: item.part })}>
                        {t("Soon")}
                      </Badge>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

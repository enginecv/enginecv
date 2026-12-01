"use client";

import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export interface SectionNavItem {
    key: string;
    label: string;
    icon?: LucideIcon | null;
}

/**
 * A short row of the CV's sections for jumping between them without going back
 * to a list. Content and Design both use it, so the same section reads and
 * behaves the same in either tab. `activeKey` null marks none (Design's whole
 * resume scope).
 */
export function SectionNavigator({
    items,
    activeKey,
    onSelect,
}: {
    items: readonly SectionNavItem[];
    activeKey: string | null;
    onSelect: (key: string) => void;
}) {
    const { t } = useTranslation();
    const activeRef = useRef<HTMLButtonElement>(null);

    // Keep the current section in view when the row scrolls sideways.
    useEffect(() => {
        activeRef.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }, [activeKey]);

    if (items.length === 0) return null;
    return (
        <nav
            aria-label={t("editor.sectionNavigator")}
            data-testid="section-navigator"
            className="flex gap-1 overflow-x-auto [scrollbar-width:thin]"
        >
            {items.map(({ key, label, icon: Icon }) => {
                const active = key === activeKey;
                return (
                    <button
                        key={key}
                        ref={active ? activeRef : undefined}
                        type="button"
                        onClick={() => onSelect(key)}
                        aria-current={active ? "true" : undefined}
                        data-testid={`section-nav-${key}`}
                        className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                            active ? "bg-surface-3 text-bright" : "text-faint hover:bg-surface-2 hover:text-strong"
                        }`}
                    >
                        {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                        {label}
                    </button>
                );
            })}
        </nav>
    );
}

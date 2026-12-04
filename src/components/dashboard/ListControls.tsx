"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, Grid2X2, Grid3X3, LayoutGrid, Rows3, type LucideIcon } from "lucide-react";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { DASHBOARD_PAGE_SIZES, type DashboardPageSize, type DashboardSort } from "@/lib/dashboard-list";
import { useTranslation } from "@/lib/i18n";
import { TOOLBAR_BUTTON_CLASS } from "./layout";

interface ChoiceMenuProps<T extends string> {
    value: T;
    options: readonly T[];
    label: (value: T) => string;
    onChange: (value: T) => void;
    title: string;
    icon: ReactNode;
    /** Short text next to the icon (e.g. "12"). Without it the full label shows, on wide screens only. */
    shortLabel?: (value: T) => string;
    testId: string;
    className?: string;
}

/**
 * A non-modal popover menu, like the template filter. A Radix Select locks
 * page scrolling while open, which hides the scrollbar and shifts the page.
 */
export function ChoiceMenu<T extends string>({ value, options, label, onChange, title, icon, shortLabel, testId, className }: ChoiceMenuProps<T>) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={`${title}: ${label(value)}`}
                    title={`${title}: ${label(value)}`}
                    data-testid={testId}
                    className={`${TOOLBAR_BUTTON_CLASS} ${className ?? ""}`}
                >
                    {icon}
                    {shortLabel
                        ? <span className="tabular-nums" aria-hidden="true">{shortLabel(value)}</span>
                        : <span className="hidden xl:inline" aria-hidden="true">{label(value)}</span>}
                    <ChevronDown className="hidden h-3.5 w-3.5 shrink-0 opacity-60 lg:block" aria-hidden="true" />
                </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-52 p-1.5">
                <p className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-faint">{title}</p>
                {options.map((option) => {
                    const isActive = option === value;
                    return (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => {
                                onChange(option);
                                setOpen(false);
                            }}
                            data-testid={`${testId}-${option}`}
                            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                                isActive ? "bg-surface-4 text-strong" : "text-mid hover:bg-surface-4/70 hover:text-strong"
                            }`}
                        >
                            {isActive ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                            ) : (
                                <span className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            {label(option)}
                        </button>
                    );
                })}
            </PopoverContent>
        </Popover>
    );
}

interface SortSelectProps {
    value: DashboardSort;
    options: readonly DashboardSort[];
    onChange: (value: DashboardSort) => void;
    /** Label for "updated" where the list has no real edit dates (built-in templates). */
    updatedLabel?: string;
    testId: string;
}

export function SortSelect({ value, options, onChange, updatedLabel, testId }: SortSelectProps) {
    const { t } = useTranslation();
    const label = (sort: DashboardSort) => (sort === "updated" && updatedLabel ? updatedLabel : t(`dashboard.sort.${sort}`));

    return (
        <ChoiceMenu
            value={options.includes(value) ? value : options[0]}
            options={options}
            label={label}
            onChange={onChange}
            title={t("dashboard.sortBy")}
            icon={<ArrowUpDown className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />}
            testId={testId}
        />
    );
}

interface PageSizeSelectProps {
    value: DashboardPageSize;
    onChange: (value: DashboardPageSize) => void;
    testId: string;
}

export function PageSizeSelect({ value, onChange, testId }: PageSizeSelectProps) {
    const { t } = useTranslation();
    const label = (size: DashboardPageSize) => (size === "all" ? t("dashboard.pageSizeAll") : t("dashboard.pageSizeOption", { count: Number(size) }));

    return (
        <ChoiceMenu
            value={value}
            options={DASHBOARD_PAGE_SIZES}
            label={label}
            onChange={onChange}
            title={t("dashboard.pageSize")}
            icon={<Rows3 className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />}
            shortLabel={(size) => (size === "all" ? t("dashboard.pageSizeAllShort") : size)}
            className="hidden sm:flex md:hidden lg:flex"
            testId={testId}
        />
    );
}

interface ViewToggleProps<T extends string> {
    value: T;
    options: readonly T[];
    icons: Record<T, LucideIcon>;
    label: (value: T) => string;
    onChange: (value: T) => void;
    testId: string;
    title?: string;
    className?: string;
}

/** Icon buttons for switching how a list is laid out; exactly one is on. */
export function ViewToggle<T extends string>({ value, options, icons, label, onChange, testId, title, className = "hidden sm:flex" }: ViewToggleProps<T>) {
    return (
        <div role="group" aria-label={title} data-testid={testId} className={`shrink-0 items-center gap-0.5 ${className}`}>
            {options.map((option) => {
                const Icon: LucideIcon = icons[option];
                return (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={option === value}
                        aria-label={label(option)}
                        title={label(option)}
                        onClick={() => onChange(option)}
                        data-testid={`${testId}-${option}`}
                        className={`flex h-9 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
                            option === value ? "bg-surface-5 text-strong" : "text-faint hover:text-strong"
                        }`}
                    >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                );
            })}
        </div>
    );
}

export type GridDensity = "large" | "normal" | "compact";
const GRID_DENSITIES = ["large", "normal", "compact"] as const;
const DENSITY_ICONS = { large: LayoutGrid, normal: Grid2X2, compact: Grid3X3 };
const DENSITY_LABEL_KEYS = { large: "palette.optionLarge", normal: "palette.optionNormal", compact: "palette.optionCompact" };

export function DensityToggle({ value, onChange, testId, className }: { value: GridDensity; onChange: (value: GridDensity) => void; testId: string; className?: string }) {
    const { t } = useTranslation();
    return (
        <ViewToggle
            value={value}
            options={GRID_DENSITIES}
            icons={DENSITY_ICONS}
            label={(density) => t("dashboard.densityTitle", { density: t(DENSITY_LABEL_KEYS[density]) })}
            onChange={onChange}
            testId={testId}
            className={className}
        />
    );
}

/** Theme and language, set apart from the tab's own actions. */
export function ToolbarPreferences() {
    return (
        <div className="flex items-center md:ml-1 md:border-l md:border-edge md:pl-2">
            <ThemeToggle buttonClassName="h-9" />
            <LanguageSwitcher compact buttonClassName="h-9" />
        </div>
    );
}

interface PagerProps {
    page: number;
    pageCount: number;
    onChange: (page: number) => void;
    testId: string;
}

/** Hidden when everything fits on one page. */
export function Pager({ page, pageCount, onChange, testId }: PagerProps) {
    const { t } = useTranslation();
    if (pageCount <= 1) return null;

    const button = "flex h-9 w-9 items-center justify-center rounded-lg border border-edge text-faint transition-colors hover:border-faint hover:text-strong disabled:opacity-35 disabled:hover:border-edge disabled:hover:text-faint";

    return (
        <nav aria-label={t("dashboard.pagination")} data-testid={testId} className="mt-8 flex items-center justify-center gap-3">
            <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label={t("dashboard.pagePrev")} data-testid={`${testId}-prev`} className={button}>
                <ChevronLeft className="h-4 w-4" />
            </button>
            <span aria-live="polite" data-testid={`${testId}-status`} className="min-w-28 text-center text-sm text-mid">
                {t("dashboard.pageStatus", { page, count: pageCount })}
            </span>
            <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pageCount} aria-label={t("dashboard.pageNext")} data-testid={`${testId}-next`} className={button}>
                <ChevronRight className="h-4 w-4" />
            </button>
        </nav>
    );
}

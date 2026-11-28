"use client";

import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { bs, de, enUS, es, fr } from "react-day-picker/locale";
import { useTranslation } from "@/lib/i18n";

import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
    /** Makes the month title a button, for jumping to another month or year. */
    onCaptionClick?: () => void;
};

const NAV_BUTTON =
    "pointer-events-auto h-7 w-7 cursor-pointer inline-flex items-center justify-center rounded-md bg-transparent text-dim hover:bg-surface-4 hover:text-strong transition-colors disabled:cursor-not-allowed disabled:opacity-30";

function Calendar({
    className,
    classNames,
    showOutsideDays = true,
    components,
    onCaptionClick,
    ...props
}: CalendarProps) {
    const { t, locale } = useTranslation();

    return (
        <DayPicker
            locale={{ en: enUS, bs, de, fr, es }[locale]}
            showOutsideDays={showOutsideDays}
            className={cn("p-3", className)}
            classNames={{
                root: "text-strong",
                months: "flex flex-col sm:flex-row gap-4 relative",
                month: "flex flex-col gap-4",
                month_caption: "flex h-7 w-full items-center justify-center",
                caption_label: "text-sm font-medium text-strong",
                // Drawn over the caption row: only the arrows take clicks, so the title between them stays clickable.
                nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex h-7 items-center justify-between px-1",
                button_previous: NAV_BUTTON,
                button_next: NAV_BUTTON,
                month_grid: "w-full border-collapse",
                weekdays: "flex w-full",
                weekday:
                    "text-faint w-9 h-8 inline-flex items-center justify-center text-[0.7rem] font-normal uppercase tracking-wider",
                week: "flex w-full mt-0.5",
                day: "h-9 w-9 p-0 text-center text-sm relative focus-within:z-10",
                day_button: cn(
                    "inline-flex items-center justify-center h-9 w-9 rounded-md text-sm font-normal text-strong",
                    "cursor-pointer hover:bg-surface-4 focus:bg-surface-4 focus:outline-none",
                    "transition-colors"
                ),
                selected:
                    "[&>button]:bg-accent [&>button]:text-surface-1 [&>button]:font-medium [&>button]:hover:bg-accent-soft",
                today: "[&>button]:ring-1 [&>button]:ring-accent/40 [&>button]:ring-inset",
                outside: "[&>button]:text-edge-strong",
                disabled: "[&>button]:text-edge [&>button]:pointer-events-none",
                hidden: "invisible",
                ...classNames,
            }}
            components={{
                Chevron: ({ orientation }) => {
                    if (orientation === "right")
                        return <ChevronRight className="h-4 w-4" />;
                    return <ChevronLeft className="h-4 w-4" />;
                },
                CaptionLabel: ({ children, className: labelClassName, ...rest }) =>
                    onCaptionClick ? (
                        <button
                            type="button"
                            onClick={onCaptionClick}
                            title={t("datePicker.chooseMonthYear")}
                            aria-label={`${typeof children === "string" ? `${children}. ` : ""}${t("datePicker.chooseMonthYear")}`}
                            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-sm font-medium text-strong transition-colors hover:bg-surface-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                        >
                            {children}
                            <ChevronDown className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                        </button>
                    ) : (
                        <span className={labelClassName} {...rest}>{children}</span>
                    ),
                ...components,
            }}
            {...props}
        />
    );
}
Calendar.displayName = "Calendar";

export { Calendar };

"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Reads a typed time as 24-hour `HH:mm`. Accepts `9`, `930`, `0930`, `9:30` and `9.30`.
 * Returns "" for an empty entry and null when the text is not a time.
 */
export function normalizeTime(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    const match = /^(\d{1,2})(?:[:.]?(\d{2}))?$/.exec(trimmed);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = match[2] === undefined ? 0 : Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

const STEP_MINUTES = 15;
const SLOTS = Array.from({ length: (24 * 60) / STEP_MINUTES }, (_, index) => {
    const total = index * STEP_MINUTES;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

export interface TimePickerProps {
    /** `HH:mm`, or "" for no time. */
    value: string;
    onChange: (value: string) => void;
    /** Lets a `<label htmlFor>` outside the picker name the field. */
    id?: string;
    testId?: string;
    disabled?: boolean;
    className?: string;
}

/** A time field in the date picker's style: type a time, or pick one from a list in 15-minute steps. */
export function TimePicker({ value, onChange, id, testId, disabled, className }: TimePickerProps) {
    const { t } = useTranslation();
    const [text, setText] = React.useState(value);
    const [open, setOpen] = React.useState(false);
    const listRef = React.useRef<HTMLDivElement | null>(null);

    React.useEffect(() => setText(value), [value]);

    const commit = (raw: string) => {
        const normalized = normalizeTime(raw);
        if (normalized === null) return;
        onChange(normalized);
        setText(normalized);
    };

    // Opens on the chosen time, or the nearest slot before it.
    React.useEffect(() => {
        if (!open) return;
        const frame = requestAnimationFrame(() => {
            const target = listRef.current?.querySelector<HTMLElement>(`[data-slot="${nearestSlot(value)}"]`);
            target?.scrollIntoView({ block: "center" });
            target?.focus();
        });
        return () => cancelAnimationFrame(frame);
    }, [open, value]);

    return (
        <div className={cn("relative", className)}>
            <Input
                id={id}
                value={text}
                placeholder="HH:MM"
                inputMode="numeric"
                disabled={disabled}
                data-testid={testId}
                onChange={(event) => {
                    setText(event.target.value);
                    const normalized = normalizeTime(event.target.value);
                    // Only a complete time is passed on while typing, so "9" does not become 09:00 mid-entry.
                    if (normalized !== null && /^\d{1,2}[:.]\d{2}$|^$/.test(event.target.value.trim())) onChange(normalized);
                }}
                onBlur={(event) => commit(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        commit(text);
                    }
                    if (event.key === "ArrowDown" && !open) {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}
                className="pr-10"
            />
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("timePicker.open")}
                        disabled={disabled}
                        className="absolute right-1.5 top-1/2 z-[1] h-7 w-7 -translate-y-1/2 rounded-md"
                    >
                        <Clock className="h-4 w-4" aria-hidden="true" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="pointer-events-auto z-[260] w-32 p-1" align="end">
                    <div ref={listRef} role="listbox" aria-label={t("timePicker.list")} className="max-h-60 overflow-y-auto">
                        {SLOTS.map((slot) => {
                            const selected = slot === value;
                            return (
                                <button
                                    key={slot}
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    data-slot={slot}
                                    onClick={() => {
                                        onChange(slot);
                                        setText(slot);
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        "block w-full rounded-md px-3 py-1.5 text-left text-sm tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                                        selected ? "bg-accent font-medium text-surface-1" : "text-strong hover:bg-surface-4",
                                    )}
                                >
                                    {slot}
                                </button>
                            );
                        })}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}

function nearestSlot(value: string): string {
    const normalized = normalizeTime(value);
    if (!normalized) return "09:00";
    const [hours, minutes] = normalized.split(":").map(Number);
    const total = hours * 60 + minutes - ((hours * 60 + minutes) % STEP_MINUTES);
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

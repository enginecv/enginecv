"use client";

import { cn } from "@/lib/utils";

/** Shown in place of a colour when none is set (transparent, or inheriting one). */
const EMPTY_PATTERN = "repeating-conic-gradient(var(--color-edge) 0 25%, transparent 0 50%) 50% / 8px 8px";

/**
 * The app's colour field: a swatch that opens the system colour picker. Use it instead of a bare
 * `<input type="color">` so every colour control looks the same.
 */
export function ColorSwatch({ value, onChange, label, shown, className, testId }: {
    /** The colour, as #rrggbb. "" when none is set. */
    value: string;
    onChange: (value: string) => void;
    /** The field's accessible name and tooltip. */
    label: string;
    /** What the swatch shows when `value` is "": another colour (an inherited one), or a checkerboard. */
    shown?: string;
    className?: string;
    testId?: string;
}) {
    const display = value || shown;
    return (
        <label
            title={label}
            className={cn(
                "relative inline-flex h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-edge transition-colors hover:border-faint focus-within:ring-2 focus-within:ring-accent/50",
                className,
            )}
            style={{ background: display || EMPTY_PATTERN }}
        >
            <input
                type="color"
                aria-label={label}
                data-testid={testId}
                // The system picker needs a concrete colour to start from.
                value={display || "#ffffff"}
                onInput={(event) => onChange((event.target as HTMLInputElement).value)}
                onChange={(event) => onChange(event.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
        </label>
    );
}

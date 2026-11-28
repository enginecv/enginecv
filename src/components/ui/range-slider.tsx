"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** The thumb, styled for both engines (WebKit/Blink and Gecko). */
const THUMB =
    "[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:transition-transform hover:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-95 " +
    "[&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent [&::-moz-range-thumb]:shadow-lg";

/**
 * The app's slider: a native range input in the app's colours. Use it instead of a bare
 * `<input type="range">` so every slider looks the same.
 */
export const RangeSlider = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
    ({ className, ...props }, ref) => (
        <input
            ref={ref}
            type="range"
            className={cn(
                "h-1.5 w-full cursor-pointer appearance-none rounded-full bg-edge outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2 disabled:cursor-not-allowed disabled:opacity-50",
                THUMB,
                className,
            )}
            {...props}
        />
    ),
);
RangeSlider.displayName = "RangeSlider";

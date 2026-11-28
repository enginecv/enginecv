"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { fieldClassName } from "@/components/ui/input";

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Trigger>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
    <SelectPrimitive.Trigger
        ref={ref}
        className={cn(
            "inline-flex h-7 items-center justify-between gap-1.5 rounded-md border border-surface-5 bg-surface-3 px-2.5 py-1 text-sm text-strong hover:border-edge focus:outline-none focus:border-faint transition-colors data-[placeholder]:text-faint [&>span]:line-clamp-1",
            className
        )}
        {...props}
    >
        {children}
        <SelectPrimitive.Icon asChild>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectScrollUpButton = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
    <SelectPrimitive.ScrollUpButton
        ref={ref}
        className={cn("flex cursor-default items-center justify-center py-1 text-faint", className)}
        {...props}
    >
        <ChevronUp className="h-4 w-4" />
    </SelectPrimitive.ScrollUpButton>
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
    <SelectPrimitive.ScrollDownButton
        ref={ref}
        className={cn("flex cursor-default items-center justify-center py-1 text-faint", className)}
        {...props}
    >
        <ChevronDown className="h-4 w-4" />
    </SelectPrimitive.ScrollDownButton>
));
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;

const SelectContent = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
    <SelectPrimitive.Portal>
        <SelectPrimitive.Content
            ref={ref}
            position={position}
            className={cn(
                "relative z-[60] max-h-[var(--radix-select-content-available-height)] min-w-[8rem] overflow-hidden rounded-md border border-edge bg-surface-1 text-strong shadow-xl",
                position === "popper" &&
                    "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
                className
            )}
            {...props}
        >
            <SelectScrollUpButton />
            <SelectPrimitive.Viewport
                className={cn(
                    "p-1",
                    position === "popper" &&
                        "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
                )}
            >
                {children}
            </SelectPrimitive.Viewport>
            <SelectScrollDownButton />
        </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
    React.ElementRef<typeof SelectPrimitive.Item>,
    React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
    <SelectPrimitive.Item
        ref={ref}
        className={cn(
            "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm py-1.5 pl-7 pr-2 text-sm outline-none hover:bg-surface-4 focus:bg-surface-4 data-[state=checked]:text-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
            className
        )}
        {...props}
    >
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
            <SelectPrimitive.ItemIndicator>
                <Check className="h-3.5 w-3.5" />
            </SelectPrimitive.ItemIndicator>
        </span>
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

/** Floating menus opened from inside a dialog must sit above every dialog layer (up to z-[240]). */
export const FLOATING_LAYER = "z-[260]";

export interface SelectFieldOption {
    value: string;
    label: React.ReactNode;
    disabled?: boolean;
}

/**
 * A form dropdown in the app's field style. Use it instead of a native `<select>` so menus look the
 * same everywhere. `value=""` shows the placeholder; option values must not be empty.
 */
function SelectField({ id, value, onValueChange, options, placeholder, disabled, testId, className, "aria-label": ariaLabel }: {
    id?: string;
    value: string;
    onValueChange: (value: string) => void;
    options: readonly SelectFieldOption[];
    placeholder?: string;
    disabled?: boolean;
    testId?: string;
    className?: string;
    "aria-label"?: string;
}) {
    const [open, setOpen] = React.useState(false);
    const selected = options.find((option) => option.value === value);
    return (
        <Select
            value={value}
            open={open}
            onOpenChange={setOpen}
            // Radix can report "" while its options re-render; no option is "", so that is never a choice.
            onValueChange={(next) => {
                if (next !== "" && next !== value) onValueChange(next);
            }}
            disabled={disabled}
        >
            <SelectTrigger id={id} aria-label={ariaLabel} data-testid={testId} className={cn(fieldClassName, "h-11 text-left", className)}>
                {/* The label is given, not looked up from mounted options, so the options can stay unmounted while closed. */}
                <SelectValue placeholder={placeholder}>{selected?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent className={FLOATING_LAYER}>
                {/*
                  Options mount only while the menu is open. Radix keeps every closed option mounted to read its
                  text, which re-renders in a loop under React 19 when the field's surroundings update, and makes
                  long lists (time zones) slow to render.
                */}
                {open && options.map((option) => (
                    <SelectItem key={option.value} value={option.value} disabled={option.disabled} data-value={option.value}>{option.label}</SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

export {
    SelectField,
    Select,
    SelectGroup,
    SelectValue,
    SelectTrigger,
    SelectContent,
    SelectItem,
};

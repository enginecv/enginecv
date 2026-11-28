"use client";

import { SelectField as UiSelectField, type SelectFieldOption } from "@/components/ui/select";
import { useId, type ReactNode } from "react";
import { Input } from "@/components/editor/FormUtils";
import type { LetterTipSection } from "@/lib/letters/tips";
import { LetterTipsLink } from "./LetterTipsLink";

/**
 * Field primitives for the letter panes. A single-line field is the CV editor's own `Input`,
 * and the multi-line one uses the same label and control styling, so a letter's form is
 * indistinguishable from the CV's.
 */
const labelClass = "text-[11px] font-medium text-faint uppercase tracking-wider";
const controlClass = "w-full bg-surface-1 border border-edge rounded-xl py-2.5 px-4 text-sm text-strong focus:outline-none focus:border-faint transition-colors placeholder:text-faint/50 disabled:opacity-60";

export function TextField({ label, value, onChange, placeholder, type = "text", disabled, testId }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    type?: string;
    disabled?: boolean;
    testId?: string;
}) {
    return (
        <Input
            label={label}
            type={type}
            value={value}
            disabled={disabled}
            placeholder={placeholder}
            data-testid={testId}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
    );
}

export function TextAreaField({ label, value, onChange, placeholder, rows = 3, disabled, testId }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
    disabled?: boolean;
    testId?: string;
}) {
    const id = useId();
    return (
        <div className="space-y-2">
            <label htmlFor={id} className={labelClass}>{label}</label>
            <textarea id={id} rows={rows} value={value} disabled={disabled} placeholder={placeholder} data-testid={testId} onChange={(event) => onChange(event.target.value)} className={`${controlClass} resize-y`} />
        </div>
    );
}

export function SelectField({ label, value, onChange, disabled, testId, id, options, hint }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    testId?: string;
    id: string;
    options: readonly SelectFieldOption[];
    hint?: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <label htmlFor={id} className={labelClass}>{label}</label>
            <UiSelectField id={id} value={value} disabled={disabled} testId={testId} onValueChange={onChange} options={options} />
            {hint}
        </div>
    );
}

/** A headed block of a letter form, in the same heading style as the CV editor's forms (no nested card). */
export function PaneSection({ title, children, testId, tips }: { title: string; children: ReactNode; testId?: string; /** Adds the Get Tips button for this section. */ tips?: LetterTipSection }) {
    return (
        <section className="space-y-4" data-testid={testId}>
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-strong/90">{title}</h3>
                {tips && <LetterTipsLink section={tips} />}
            </div>
            {children}
        </section>
    );
}

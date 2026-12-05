"use client";

import type { HTMLAttributes } from "react";
import { X } from "lucide-react";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const PLACEMENTS = {
    center: { overlay: "items-center justify-center p-4", panel: "rounded-2xl border" },
    /** Near the top, so the panel does not jump while its content changes height. */
    top: { overlay: "items-start justify-center p-4 pt-[8vh]", panel: "rounded-2xl border" },
    /** A bottom sheet on phones, centered from sm up. */
    sheet: { overlay: "items-end justify-center sm:items-center sm:p-4", panel: "rounded-t-2xl border sm:rounded-2xl" },
    /** A full-height panel on the right. */
    side: { overlay: "justify-end", panel: "border-l" },
};

interface DialogProps extends HTMLAttributes<HTMLDivElement> {
    /** Escape and a click outside. Leave out while the dialog must not be dismissed. */
    onClose?: () => void;
    placement?: keyof typeof PLACEMENTS;
    /** Stacking order, for a dialog opened from another one. */
    layer?: number;
}

/** A modal dialog, open for as long as it is rendered. Give it an aria-label or aria-labelledby. */
export function Dialog({ onClose, placement = "center", layer = 200, className, children, ...props }: DialogProps) {
    const ref = useDialogFocus<HTMLDivElement>(true, onClose);
    const { overlay, panel } = PLACEMENTS[placement];
    return (
        <div className={cn("fixed inset-0 flex print:hidden", overlay)} style={{ zIndex: layer }}>
            <div className="absolute inset-0 bg-surface-0/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
            <div ref={ref} role="dialog" aria-modal="true" className={cn("relative w-full border-edge bg-surface-4 text-strong shadow-2xl", panel, className)} {...props}>
                {children}
            </div>
        </div>
    );
}

/** The close button in a dialog's top right corner. */
export function DialogClose({ onClick, label, disabled, className }: { onClick: () => void; label?: string; disabled?: boolean; className?: string }) {
    const { t } = useTranslation();
    return (
        <Button type="button" variant="ghost" size="icon-sm" onClick={onClick} disabled={disabled} aria-label={label ?? t("common.close")} className={cn("absolute right-3 top-3", className)}>
            <X className="h-4 w-4" aria-hidden="true" />
        </Button>
    );
}

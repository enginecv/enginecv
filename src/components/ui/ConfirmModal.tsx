"use client";

import { useId } from "react";
import { useTranslation } from "@/lib/i18n";
import { Button } from "./button";
import { Dialog } from "./dialog";

/** Asks before something happens. Always on top, since it is often opened from another dialog. */
export function ConfirmModal({
    open,
    title,
    description,
    confirmLabel,
    onConfirm,
    onCancel,
    destructive,
    secondaryAction,
}: {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
    destructive?: boolean;
    secondaryAction?: { label: string; onClick: () => void };
}) {
    const { t } = useTranslation();
    const titleId = useId();
    const descriptionId = useId();

    if (!open) return null;

    return (
        <Dialog onClose={onCancel} layer={240} aria-labelledby={titleId} aria-describedby={descriptionId} className="max-w-md p-6">
            <h2 id={titleId} className="text-lg font-semibold text-strong">{title}</h2>
            <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-mid">{description}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onCancel}>{t("dashboard.cancel")}</Button>
                {secondaryAction && <Button type="button" variant="secondary" onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>}
                <Button type="button" variant={destructive ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
            </div>
        </Dialog>
    );
}

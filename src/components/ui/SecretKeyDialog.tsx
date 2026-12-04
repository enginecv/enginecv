"use client";

import { createPortal } from "react-dom";
import { AlertTriangle, KeyRound } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Dialog, DialogClose } from "./dialog";
import { PasswordField } from "./PasswordField";
import { Button } from "@/components/ui/button";

interface SecretKeyDialogProps {
    open: boolean;
    title: string;
    description: string;
    value: string;
    onValueChange: (value: string) => void;
    onConfirm: () => void;
    onCancel: () => void;
    confirmLabel: string;
    warning?: string;
    error?: string | null;
    inputLabel?: string;
    placeholder?: string;
    confirmDisabled?: boolean;
}

export function SecretKeyDialog({
    open,
    title,
    description,
    value,
    onValueChange,
    onConfirm,
    onCancel,
    confirmLabel,
    warning,
    error,
    inputLabel,
    placeholder,
    confirmDisabled = false,
}: SecretKeyDialogProps) {
    const { t } = useTranslation();
    const resolvedInputLabel = inputLabel ?? t("secretKey.inputLabel");
    const resolvedPlaceholder = placeholder ?? t("secretKey.placeholder");

    if (!open || typeof document === "undefined") {
        return null;
    }

    return createPortal(
        <Dialog onClose={onCancel} layer={220} aria-label={title} className="max-w-md p-6 sm:p-8">
                <DialogClose onClick={onCancel} />

                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-xl bg-accent/10 text-accent">
                        <KeyRound className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-semibold text-strong">{title}</h2>
                </div>

                <p className="text-faint text-sm leading-relaxed">{description}</p>

                {warning && (
                    <div className="mt-5 rounded-xl border border-warning/20 bg-warning/10 px-4 py-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                            <p className="text-xs text-bright leading-relaxed">{warning}</p>
                        </div>
                    </div>
                )}

                <div className="mt-5">
                    <PasswordField
                        label={resolvedInputLabel}
                        value={value}
                        onChange={onValueChange}
                        autoComplete="current-password"
                        spellCheck={false}
                        autoFocus
                        placeholder={resolvedPlaceholder}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" && !confirmDisabled) {
                                event.preventDefault();
                                onConfirm();
                            }
                        }}
                    />
                </div>

                {error && (
                    <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger-soft">
                        {error}
                    </div>
                )}

                <div className="mt-6 flex gap-3 justify-end">
                    <Button
                        type="button"
                        onClick={onCancel}
                        variant="ghost"
                    >
                        {t("dashboard.cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={confirmDisabled}
                    >
                        {confirmLabel}
                    </Button>
                </div>
        </Dialog>,
        document.body
    );
}

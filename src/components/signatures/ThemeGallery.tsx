"use client";

import { Check, X } from "lucide-react";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useTranslation } from "@/lib/i18n";
import { renderSignatureHtml } from "@/lib/signatures/render";
import { resolveSignature } from "@/lib/signatures/resolve";
import type { EmailSignature } from "@/lib/signatures/schema";
import { applyTheme, SIGNATURE_THEMES } from "@/lib/signatures/themes";
import type { Resume } from "@/lib/schema";
import { cn } from "@/lib/utils";
import { SignatureFrame } from "./SignatureFrame";

/**
 * Every theme, drawn with the person's own details (not stock ones), so they choose by how their
 * signature will look. Picking one changes only the look.
 */
export function ThemeGallery({ signature, cv, onPick, onClose }: { signature: EmailSignature; cv: Resume | null; onPick: (themeId: string) => void; onClose: () => void }) {
    const { t } = useTranslation();
    const ref = useDialogFocus<HTMLDivElement>(true, onClose);
    const origin = window.location.origin;
    return (
        <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto p-4 sm:p-8">
            <div className="fixed inset-0 bg-surface-2/80 backdrop-blur-md" onClick={onClose} />
            <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="signature-themes-title" className="glass-panel relative w-full max-w-5xl rounded-2xl p-6 shadow-2xl" data-testid="signature-theme-gallery">
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                        <h2 id="signature-themes-title" className="text-lg font-bold text-strong">{t("signatures.theme.galleryTitle")}</h2>
                        <p className="mt-1 text-sm text-mid">{t("signatures.theme.galleryHint")}</p>
                    </div>
                    <button type="button" onClick={onClose} aria-label={t("common.close")} className="rounded-lg p-2 text-faint transition-colors hover:text-strong">
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {SIGNATURE_THEMES.map((theme) => {
                        const active = signature.design.theme === theme.id;
                        const html = renderSignatureHtml(resolveSignature({ ...signature, design: applyTheme(signature.design, theme.id) }, cv), { iconOrigin: origin });
                        const name = t(`signatures.theme.${theme.id}`);
                        return (
                            <button
                                key={theme.id}
                                type="button"
                                onClick={() => onPick(theme.id)}
                                aria-pressed={active}
                                aria-label={t("signatures.theme.use", { theme: name })}
                                data-testid={`signature-theme-${theme.id}`}
                                className={cn(
                                    "group flex flex-col overflow-hidden rounded-xl border text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                                    active ? "border-accent" : "border-edge hover:border-faint",
                                )}
                            >
                                {/* Mail apps show signatures on white, so the themes are judged there. */}
                                <span className="flex h-52 items-center overflow-hidden bg-white p-4" aria-hidden="true">
                                    <span className="block w-full origin-top-left">
                                        <SignatureFrame html={html} title={name} interactive={false} />
                                    </span>
                                </span>
                                <span className="flex items-center justify-between gap-2 border-t border-edge bg-surface-1 px-3 py-2.5">
                                    <span className="text-sm font-medium text-strong">{name}</span>
                                    {active && <Check className="h-4 w-4 text-accent" aria-hidden="true" />}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

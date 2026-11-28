"use client";

import { Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTranslation } from "@/lib/i18n";
import type { ResolvedSignature } from "@/lib/signatures/resolve";
import { cn } from "@/lib/utils";
import { SignatureFrame } from "./SignatureFrame";
import { contrastRatio } from "@/lib/signatures/color";

const MAIL_APPS = ["gmail", "outlook", "apple"] as const;

/**
 * The signature where it will live: under a short message in an email, exactly as pasted. The
 * background can be dark to show how it reads in a dark mail app, and the width a phone's.
 */
export function SignaturePreview({ resolved, html }: { resolved: ResolvedSignature; html: string }) {
    const { t } = useTranslation();
    const [dark, setDark] = useState(false);
    const [phone, setPhone] = useState(false);
    const empty = !Object.values(resolved.details).some(Boolean) && resolved.links.length === 0 && !resolved.imageUrl;
    const darkBackground = "#1f1f1f";
    const hardToRead = dark && [resolved.design.textColor, resolved.design.accentColor].some((color) => contrastRatio(color, darkBackground) < 3);
    // Plain dark-grey icons vanish on a dark background; the circled ones do not.
    const iconsHidden = dark && resolved.links.length > 0 && resolved.design.links.style !== "text" && resolved.design.links.iconColor === "mono" && resolved.design.links.iconShape === "none";

    return (
        <div className="flex h-full flex-col overflow-y-auto" data-testid="signature-preview">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-end gap-2 border-b border-edge bg-surface-4/95 px-4 py-2.5 backdrop-blur">
                <ToggleGroup type="single" value={dark ? "dark" : "light"} onValueChange={(value) => value && setDark(value === "dark")} aria-label={t("signatures.preview.background")}>
                    <ToggleGroupItem value="light" aria-label={t("signatures.preview.light")} title={t("signatures.preview.light")} data-testid="signature-preview-light"><Sun className="h-3.5 w-3.5" aria-hidden="true" /></ToggleGroupItem>
                    <ToggleGroupItem value="dark" aria-label={t("signatures.preview.dark")} title={t("signatures.preview.dark")} data-testid="signature-preview-dark"><Moon className="h-3.5 w-3.5" aria-hidden="true" /></ToggleGroupItem>
                </ToggleGroup>
                <ToggleGroup type="single" value={phone ? "phone" : "desktop"} onValueChange={(value) => value && setPhone(value === "phone")} aria-label={t("signatures.preview.width")}>
                    <ToggleGroupItem value="desktop" aria-label={t("signatures.preview.desktop")} title={t("signatures.preview.desktop")}><Monitor className="h-3.5 w-3.5" aria-hidden="true" /></ToggleGroupItem>
                    <ToggleGroupItem value="phone" aria-label={t("signatures.preview.phone")} title={t("signatures.preview.phone")} data-testid="signature-preview-phone"><Smartphone className="h-3.5 w-3.5" aria-hidden="true" /></ToggleGroupItem>
                </ToggleGroup>
            </div>

            <div className="flex justify-center px-4 py-8 sm:px-8">
                <article
                    aria-label={t("signatures.preview.label")}
                    className={cn("h-fit w-full overflow-hidden rounded-xl border shadow-xl transition-[max-width] duration-300", phone ? "max-w-[375px]" : "max-w-[680px]", dark ? "border-white/10" : "border-black/10")}
                    style={{ background: dark ? darkBackground : "#ffffff", color: dark ? "#e8e8e8" : "#1f2933" }}
                >
                    {/* Fixed mail-app colours (not the app's theme): the signature is judged on a real message. */}
                    <dl className="space-y-1 border-b px-5 py-3 text-[13px]" style={{ borderColor: dark ? "#333333" : "#e5e7eb" }}>
                        {(["to", "subject"] as const).map((key) => (
                            <div key={key} className="flex gap-3">
                                <dt className="w-16 shrink-0 opacity-60">{t(`signatures.preview.${key}`)}</dt>
                                <dd className="min-w-0 truncate">{t(`signatures.preview.${key}Value`)}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="space-y-3 px-5 pt-5 text-[14px] leading-relaxed" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
                        <p>{t("signatures.preview.greeting")}</p>
                        <p>{t("signatures.preview.body")}</p>
                        <p>{t("signatures.preview.closing")}</p>
                    </div>
                    <div className="px-5 pb-6 pt-4">
                        {empty ? (
                            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm opacity-70" style={{ borderColor: dark ? "#444444" : "#d1d5db" }} data-testid="signature-preview-empty">
                                {t("signatures.preview.empty")}
                            </p>
                        ) : (
                            <SignatureFrame html={html} background={dark ? "#1f1f1f" : "#ffffff"} title={t("signatures.preview.frame")} testId="signature-preview-frame" />
                        )}
                    </div>
                </article>
            </div>

            {(hardToRead || iconsHidden) && (
                <div role="status" className="mx-auto -mt-4 mb-6 w-full max-w-[680px] space-y-1 px-4 text-xs text-mid sm:px-8" data-testid="signature-dark-contrast">
                    {hardToRead && <p>{t("signatures.preview.darkContrast")}</p>}
                    {iconsHidden && <p data-testid="signature-dark-icons">{t("signatures.preview.darkIcons")}</p>}
                </div>
            )}

            <section className="mx-auto w-full max-w-[680px] space-y-2 px-4 pb-8 sm:px-8" data-testid="signature-setup">
                <h3 className="text-sm font-medium text-strong/90">{t("signatures.setup.title")}</h3>
                <p className="text-xs text-mid">{t("signatures.setup.intro")}</p>
                {MAIL_APPS.map((app) => (
                    <details key={app} className="group rounded-xl border border-edge bg-surface-1 px-4 py-3 text-sm">
                        <summary className="cursor-pointer font-medium text-strong marker:text-faint">{t(`signatures.setup.${app}.name`)}</summary>
                        <ol className="mt-2 list-decimal space-y-1 pl-5 text-mid">
                            {t(`signatures.setup.${app}.steps`).split("\n").map((step) => <li key={step}>{step}</li>)}
                        </ol>
                    </details>
                ))}
            </section>
        </div>
    );
}

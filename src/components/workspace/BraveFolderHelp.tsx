"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { copyTextToClipboard } from "@/lib/export-clipboard";
import { useTranslation } from "@/lib/i18n";

const BRAVE_FLAG_URL = "brave://flags/#file-system-access-api";

/**
 * How to turn folder access on in Brave, which blocks it by default. Browsers refuse to open
 * brave:// addresses from a web page, so the address is there to copy instead of to click.
 */
export function BraveFolderHelp() {
    const { t } = useTranslation();
    const addressRef = useRef<HTMLElement>(null);
    const [status, setStatus] = useState<"idle" | "copied" | "denied">("idle");

    const copy = async () => {
        try {
            await copyTextToClipboard(BRAVE_FLAG_URL);
            setStatus("copied");
        } catch {
            if (addressRef.current) window.getSelection()?.selectAllChildren(addressRef.current);
            setStatus("denied");
        }
    };

    return (
        <section data-testid="workspace-unsupported" className="rounded-xl border border-edge bg-surface-1 p-4 text-sm text-mid">
            <h3 className="font-medium text-strong">{t("workspace.brave.title")}</h3>
            <p className="mt-1">{t("workspace.brave.intro")}</p>

            <ol className="mt-3 list-decimal space-y-3 pl-5 marker:text-faint">
                <li>
                    {t("workspace.brave.step1")}
                    {status === "denied" && <p role="alert" className="mt-1 text-xs">{t("authoring.copyForAi.fallback")}</p>}
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-edge bg-surface-2 p-1 pl-3">
                        <code ref={addressRef} className="min-w-0 flex-1 select-all font-[family-name:var(--font-geist-mono)] text-xs text-strong [overflow-wrap:anywhere]">{BRAVE_FLAG_URL}</code>
                        <Button type="button" variant="secondary" size="sm" onClick={() => void copy()} data-testid="brave-flag-copy" aria-live="polite" className="shrink-0">
                            {status === "copied" ? <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                            {t(status === "copied" ? "authoring.copyForAi.done" : "authoring.copyForAi.button")}
                        </Button>
                    </div>
                </li>
                <li>{t("workspace.brave.step2")}</li>
                <li>{t("workspace.brave.step3")}</li>
            </ol>

            <p className="mt-4 border-t border-edge pt-3 text-xs leading-relaxed text-faint">{t("workspace.brave.note")}</p>
        </section>
    );
}

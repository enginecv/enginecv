"use client";

import Link from "next/link";
import { HardDrive, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { APP_VERSION } from "@/lib/app-version";
import { isAppOnly } from "@/lib/hosted";
import { useTranslation } from "@/lib/i18n";
import { useClientPreferencesStore } from "@/lib/preferences/store";
import { ENGINECV_REPO_URL, getKofiUrl } from "@/lib/support";

/** Self-hosted copies only: people expect a server to hold their CVs, so say where they are, until dismissed. */
export function SelfHostedNote() {
    const { t } = useTranslation();
    const hydrated = useClientPreferencesStore((state) => state.hydrated);
    const hidden = useClientPreferencesStore((state) => state.preferences.onboarding.browserNoteHidden);
    const updateSection = useClientPreferencesStore((state) => state.updateSection);
    if (!isAppOnly() || !hydrated || hidden) return null;

    return (
        <aside className="mb-6 flex items-start gap-3 rounded-xl border border-edge bg-surface-1 p-4 text-sm text-mid" data-testid="self-hosted-note">
            <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-faint" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-3">
                <p>{t("selfHosted.note")}</p>
                <Link href="/your-data" className={buttonVariants({ variant: "secondary", size: "sm" })}>{t("selfHosted.noteAction")}</Link>
            </div>
            <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("common.close")}
                onClick={() => updateSection("onboarding", { browserNoteHidden: true })}
                data-testid="self-hosted-note-close"
            >
                <X className="h-4 w-4" aria-hidden="true" />
            </Button>
        </aside>
    );
}

/** Self-hosted copies only: the installed version (opens the releases page) and the one support link. */
export function SelfHostedLinks() {
    const { t } = useTranslation();
    if (!isAppOnly()) return null;
    const link = "rounded transition-colors hover:text-strong";

    return (
        <p className="flex items-center justify-between gap-2 px-3 text-xs text-faint" data-testid="self-hosted-links">
            <a href={`${ENGINECV_REPO_URL}/releases`} target="_blank" rel="noreferrer" title={t("selfHosted.releases")} className={link}>
                v{APP_VERSION}
                <span className="sr-only">, {t("selfHosted.releases")}</span>
            </a>
            <a href={getKofiUrl("self-hosted")} target="_blank" rel="noreferrer" title={t("landing.support.cta")} className={link}>
                {t("selfHosted.support")}
            </a>
        </p>
    );
}

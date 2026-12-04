"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n";
import { createResumeFromExample } from "@/lib/onboarding/create-example";
import { EXAMPLE_ROLES, type ExampleRoleId } from "@/lib/onboarding/examples";

/** "Start from an example": pick a role, get a filled-in resume to overwrite. */
export default function ExamplePickerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { t, locale } = useTranslation();
    const router = useRouter();
    const titleId = useId();
    const introId = useId();
    const [pendingRole, setPendingRole] = useState<ExampleRoleId | null>(null);
    const [error, setError] = useState<string | null>(null);
    const close = () => {
        if (pendingRole) return;
        setError(null);
        onClose();
    };

    if (!open) return null;

    const pick = async (roleId: ExampleRoleId, titleKey: string) => {
        setPendingRole(roleId);
        setError(null);
        try {
            const id = await createResumeFromExample(roleId, locale, t("onboarding.example.resumeTitle", { role: t(titleKey) }));
            router.push(`/editor/${id}`);
        } catch (cause) {
            console.error("[EngineCV] Creating an example resume failed.", cause);
            setError(t("onboarding.example.error"));
            setPendingRole(null);
        }
    };

    return (
        <Dialog onClose={close} aria-labelledby={titleId} aria-describedby={introId} data-testid="example-picker-dialog" className="max-h-[90vh] max-w-lg overflow-y-auto p-6 sm:p-8">
                <DialogClose onClick={close} />

                <h2 id={titleId} className="mb-2 text-xl font-semibold text-strong">{t("onboarding.example.dialogTitle")}</h2>
                <p id={introId} className="mb-6 text-sm text-faint">{t("onboarding.example.dialogIntro")}</p>

                <ul className="space-y-3">
                    {EXAMPLE_ROLES.map((role) => (
                        <li key={role.id}>
                            <button
                                type="button"
                                onClick={() => void pick(role.id, role.titleKey)}
                                disabled={pendingRole !== null}
                                aria-busy={pendingRole === role.id || undefined}
                                data-testid={`example-role-${role.id}`}
                                className="flex w-full items-start gap-3 rounded-xl border border-edge bg-surface-1 p-4 text-left transition-all hover:border-faint hover:bg-edge focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-medium text-strong">{t(role.titleKey)}</span>
                                    <span className="block text-xs text-faint">{t(role.hintKey)}</span>
                                </span>
                                {pendingRole === role.id && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-faint" aria-hidden="true" />}
                            </button>
                        </li>
                    ))}
                </ul>

                {error && <p role="alert" className="mt-4 text-sm text-danger-soft">{error}</p>}
        </Dialog>
    );
}

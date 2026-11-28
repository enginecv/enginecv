"use client";

import { DocumentTitleInput } from "@/components/editor/shell/EditorShell";
import { DocStateBadge } from "@/components/workspace/DocStateBadge";
import { useTranslation } from "@/lib/i18n";
import { useResumeStore } from "@/lib/store";

/** The CV name in the editor header, with the workspace folder's state next to it. */
export function CvTitleInput() {
    const { t } = useTranslation();
    const title = useResumeStore((state) => state.resume.meta?.title || "");
    const resumeId = useResumeStore((state) => state.activeResumeId);
    const updateMeta = useResumeStore((state) => state.updateMeta);

    return (
        <>
            <DocumentTitleInput
                value={title}
                placeholder={t("dashboard.cv")}
                label={t("dashboard.editMeta")}
                testId="cv-title-input"
                onChange={(value) => updateMeta({ title: value })}
            />
            <DocStateBadge docId={resumeId} />
        </>
    );
}

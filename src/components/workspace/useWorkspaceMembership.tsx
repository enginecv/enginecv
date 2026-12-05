"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState, type ReactNode } from "react";
import { db } from "@/lib/db";
import { useTranslation } from "@/lib/i18n";
import { excludeFromWorkspace, includeInWorkspace, useWorkspaceStore } from "@/lib/workspace/controller";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

function IncludeDialog({ onChoose, onCancel }: { onChoose: (choice: "keep-app" | "use-file") => void; onCancel: () => void }) {
    const { t } = useTranslation();
    return (
        <Dialog onClose={onCancel} aria-label={t("workspace.include.title")} data-testid="workspace-include" className="max-w-md p-6">
            <h3 className="text-lg font-semibold text-strong">{t("workspace.include.title")}</h3>
            <p className="mt-2 text-sm text-mid">{t("workspace.include.body")}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" onClick={() => onChoose("use-file")} data-testid="workspace-include-file" variant="secondary">{t("workspace.include.useFile")}</Button>
                <Button type="button" onClick={() => onChoose("keep-app")} data-testid="workspace-include-app">{t("workspace.include.keepApp")}</Button>
            </div>
        </Dialog>
    );
}

/**
 * The "leave out of / add to workspace folder" choice for one document. `item` is null when no folder
 * is connected or the document is not known to it; render `dialog` once wherever the item is used.
 */
export function useWorkspaceMembership(docId: string | null | undefined): { item: { label: string; onClick: () => void; testId: string } | null; dialog: ReactNode } {
    const { t } = useTranslation();
    const connected = useWorkspaceStore((state) => state.phase === "connected");
    const row = useLiveQuery(() => (docId ? db.workspaceDocs.get(docId) : undefined), [docId]);
    const [asking, setAsking] = useState(false);
    if (!connected || !row) return { item: null, dialog: null };

    const item = row.included
        ? { label: t("workspace.menu.exclude"), onClick: () => void excludeFromWorkspace(row.docId), testId: "workspace-menu-exclude" }
        : { label: t("workspace.menu.include"), onClick: () => (row.fileName ? setAsking(true) : void includeInWorkspace(row.docId, "keep-app")), testId: "workspace-menu-include" };
    // Cards are clickable; a click inside the dialog must not open the document behind it.
    const dialog = asking ? <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}><IncludeDialog onCancel={() => setAsking(false)} onChoose={(choice) => { setAsking(false); void includeInWorkspace(row.docId, choice); }} /></div> : null;
    return { item, dialog };
}

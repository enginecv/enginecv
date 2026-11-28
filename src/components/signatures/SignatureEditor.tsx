"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AlertTriangle, ClipboardCopy, Eye, FileText, Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Group, Panel } from "react-resizable-panels";
import {
    DocumentTitleInput,
    EditorTabs,
    EditorBackLink,
    EditorFrame,
    EditorHeader,
    EditorSurface,
    MobilePaneBar,
    MobilePaneButton,
    PanelSeparator,
    SaveStatus,
    useEditorMobileLayout,
} from "@/components/editor/shell/EditorShell";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { db } from "@/lib/db";
import { useTranslation } from "@/lib/i18n";
import { renderSignatureHtml } from "@/lib/signatures/render";
import { linkSignatureToCv, makeSignatureStandalone } from "@/lib/signatures/store";
import { useSignature } from "@/lib/signatures/use-signature";
import { DetailsPane, DisclaimerPane, ExtrasPane, LinksPane, SourcePane } from "./SignatureForm";
import { DesignPane } from "./SignatureDesignPane";
import { ThemeGallery } from "./ThemeGallery";
import { applyTheme } from "@/lib/signatures/themes";
import { SignatureExportDialog } from "./SignatureExportDialog";
import { SignaturePreview } from "./SignaturePreview";

export const SIGNATURES_HREF = "/dashboard?tab=signatures";

/** Stable ids so the split keeps its sizes. */
const PANEL_ID = { form: "signature-form", preview: "signature-preview" } as const;

/** The email signature editor, in the same shell as the CV, letter and template editors. */
export function SignatureEditor({ signatureId }: { signatureId: string }) {
    const { t } = useTranslation();
    const { loadState, signature, cv, resolved, saveState, conflict, update, keepMine, loadTheirs, flush } = useSignature(signatureId);
    const isMobileLayout = useEditorMobileLayout();
    const [pane, setPane] = useState<"edit" | "preview">("edit");
    const [exportOpen, setExportOpen] = useState(false);
    // A new signature opens on the themes (the dashboard adds ?themes), so it starts from a designed look.
    const [themesOpen, setThemesOpen] = useState(() => new URLSearchParams(window.location.search).has("themes"));
    const closeThemes = () => {
        setThemesOpen(false);
        const url = new URL(window.location.href);
        if (url.searchParams.has("themes")) {
            url.searchParams.delete("themes");
            window.history.replaceState(window.history.state, "", url);
        }
    };
    const [busy, setBusy] = useState(false);
    const [formTab, setFormTab] = useState<"content" | "design">("content");
    const [actionError, setActionError] = useState(false);
    const cvs = useLiveQuery(async () => (await db.resumes.toArray()).map((row) => ({ id: row.id as string, label: row.meta?.title?.trim() || row.basics?.name?.trim() || t("dashboard.untitled") })), [t]) ?? [];
    // What is copied links its icons on enginecv.app; the preview loads the same files from this site.
    const html = useMemo(() => (resolved ? renderSignatureHtml(resolved) : ""), [resolved]);
    const previewHtml = useMemo(() => (resolved ? renderSignatureHtml(resolved, { iconOrigin: window.location.origin }) : ""), [resolved]);

    if (loadState === "loading") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-surface-2">
                <Loader2 className="h-6 w-6 animate-spin text-strong" aria-label={t("signatures.editor.loading")} />
            </div>
        );
    }
    if (loadState === "missing" || !signature) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-2 text-strong" data-testid="signature-missing">
                <p className="text-sm text-bright">{t("signatures.editor.missing")}</p>
                <Link href={SIGNATURES_HREF} className="rounded-xl border border-edge px-4 py-2 text-sm font-medium text-bright hover:border-faint hover:text-strong">{t("signatures.editor.back")}</Link>
            </div>
        );
    }

    /** Changes where the details come from. Pending edits are saved first, so they are part of the change. */
    const changeSource = async (cvId: string | null) => {
        if (cvId === signature.cvId) return;
        setBusy(true);
        setActionError(false);
        try {
            await flush();
            if (cvId) await linkSignatureToCv(signature.id, cvId);
            else await makeSignatureStandalone(signature.id);
        } catch {
            setActionError(true);
        } finally {
            setBusy(false);
        }
    };

    const form = (
        <div className="flex h-full flex-col gap-4" data-testid="signature-form">
            <EditorTabs
                tabs={[{ id: "content", label: t("signatures.tab.content") }, { id: "design", label: t("signatures.tab.design") }]}
                active={formTab}
                onChange={setFormTab}
                testIdPrefix="signature-tab"
            />
            <div className="min-h-0 flex-1 space-y-8 overflow-y-auto pb-10 pr-1">
                {formTab === "content" ? (
                    <>
                        {resolved?.cvMissing && (
                            <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-surface-4 px-4 py-3" data-testid="signature-cv-missing">
                                <AlertTriangle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                                <p className="min-w-0 flex-1 basis-56 text-xs text-mid">{t("signatures.editor.cvMissing")}</p>
                            </div>
                        )}
                        {actionError && <p role="alert" className="text-sm text-danger">{t("signatures.editor.actionError")}</p>}
                        <SourcePane signature={signature} cvs={cvs} busy={busy} onSource={(cvId) => void changeSource(cvId)} />
                        {resolved && <DetailsPane signature={signature} cv={cv} resolved={resolved} onChange={update} />}
                        <LinksPane signature={signature} cv={cv} onChange={update} />
                        {resolved && <ExtrasPane signature={signature} resolved={resolved} onChange={update} />}
                        <DisclaimerPane signature={signature} onChange={update} />
                    </>
                ) : (
                    <DesignPane signature={signature} onChange={update} onBrowseThemes={() => setThemesOpen(true)} />
                )}
            </div>
        </div>
    );

    const preview = (
        <EditorSurface testId="signature-preview-pane">
            {resolved && <SignaturePreview resolved={resolved} html={previewHtml} />}
        </EditorSurface>
    );

    const displayTitle = signature.title.trim() || t("signatures.untitled");

    return (
        <EditorFrame testId="signature-editor">
            <EditorHeader
                back={<EditorBackLink href={SIGNATURES_HREF} label={t("signatures.editor.back")} />}
                title={
                    <>
                        <DocumentTitleInput
                            value={signature.title}
                            placeholder={t("signatures.untitled")}
                            label={t("signatures.editor.titleLabel")}
                            testId="signature-title"
                            onChange={(title) => update((current) => ({ ...current, title }))}
                        />
                        <SaveStatus
                            testId="signature-save-state"
                            state={
                                saveState === "saving" ? { kind: "saving" }
                                    : saveState === "error" ? { kind: "error", message: t("letters.editor.saveError") }
                                        : saveState === "saved" ? { kind: "saved", at: signature.updatedAt }
                                            : { kind: "idle" }
                            }
                        />
                    </>
                }
                actions={
                    <>
                        <ThemeToggle />
                        <LanguageSwitcher compact />
                        <button
                            type="button"
                            onClick={() => setExportOpen(true)}
                            disabled={!resolved}
                            data-testid="signature-export-button"
                            className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-2.5 text-xs font-medium text-accent transition-colors hover:border-accent/50 hover:bg-accent/15 disabled:opacity-50"
                        >
                            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t("signatures.editor.getSignature")}</span>
                        </button>
                    </>
                }
            />

            {conflict && (
                <div role="alert" className="mx-3 mb-2 flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-surface-4 px-4 py-3 sm:mx-6" data-testid="signature-conflict">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <div className="min-w-0 flex-1 basis-64">
                        <p className="text-sm font-medium text-strong">{t("signatures.conflict.title")}</p>
                        <p className="text-xs text-mid">{t("signatures.conflict.body")}</p>
                    </div>
                    <button type="button" onClick={keepMine} className="rounded-lg border border-edge bg-surface-1 px-3 py-1.5 text-xs font-medium text-strong hover:border-faint">{t("letters.conflict.keepMine")}</button>
                    <button type="button" onClick={loadTheirs} className="rounded-lg border border-edge bg-surface-1 px-3 py-1.5 text-xs font-medium text-strong hover:border-faint">{t("letters.conflict.loadTheirs")}</button>
                </div>
            )}

            <main className="min-h-0 flex-1 px-3 pb-3 sm:px-6 sm:pb-4">
                {isMobileLayout ? (
                    <div className="h-full pb-20">{pane === "edit" ? form : preview}</div>
                ) : (
                    <Group orientation="horizontal">
                        <Panel id={PANEL_ID.form} defaultSize={40} minSize={28} className="z-10 flex flex-col">
                            {form}
                        </Panel>
                        <PanelSeparator />
                        <Panel id={PANEL_ID.preview} defaultSize={60} minSize={30} className="flex h-full justify-center">
                            {preview}
                        </Panel>
                    </Group>
                )}
            </main>

            {isMobileLayout && (
                <MobilePaneBar>
                    <MobilePaneButton testId="signature-pane-edit" active={pane === "edit"} onClick={() => setPane("edit")} icon={<FileText className="h-3.5 w-3.5 shrink-0" />} label={t("signatures.editor.pane.edit")} />
                    <MobilePaneButton testId="signature-pane-preview" active={pane === "preview"} onClick={() => setPane("preview")} icon={<Eye className="h-3.5 w-3.5 shrink-0" />} label={t("signatures.editor.pane.preview")} />
                </MobilePaneBar>
            )}

            {themesOpen && (
                <ThemeGallery
                    signature={signature}
                    cv={cv}
                    onClose={closeThemes}
                    onPick={(themeId) => {
                        update((current) => ({ ...current, design: applyTheme(current.design, themeId) }));
                        closeThemes();
                    }}
                />
            )}
            {resolved && exportOpen && <SignatureExportDialog onClose={() => setExportOpen(false)} resolved={resolved} html={html} title={displayTitle} />}
        </EditorFrame>
    );
}

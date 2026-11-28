"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileText, Loader2, Lock, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { Group, Panel } from "react-resizable-panels";

import { useResumeStore } from "@/lib/store";
import { db } from "@/lib/db";
import { ResumePreview } from "@/components/editor/ResumePreview";
import { CustomizeSidebar } from "@/components/editor/CustomizeSidebar";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DocumentTitleInput, EditorBackLink, EditorFrame, EditorHeader, EditorSurface, MobilePaneBar, MobilePaneButton, PanelSeparator, SaveStatus, useEditorMobileLayout } from "@/components/editor/shell/EditorShell";

export default function TemplateEditorPage({ params }: { params: Promise<{ id: string }> }) {
    const { t } = useTranslation();
    const unwrappedParams = use(params);
    const { id } = unwrappedParams;
    const router = useRouter();

    const documentMode = useResumeStore((s) => s.documentMode);
    const activeTemplateId = useResumeStore((s) => s.activeTemplateId);
    const templateMeta = useResumeStore((s) => s.templateMeta);
    const isTemplateReadOnly = useResumeStore((s) => s.isTemplateReadOnly);
    const isSaving = useResumeStore((s) => s.isSaving);
    const isDirty = useResumeStore((s) => s.isDirty);
    const lastSavedAt = useResumeStore((s) => s.lastSavedAt);
    const paperSize = useResumeStore((s) => s.paperSize);
    const loadTemplateFromDb = useResumeStore((s) => s.loadTemplateFromDb);
    const saveTemplateToDb = useResumeStore((s) => s.saveTemplateToDb);
    const setTemplateMeta = useResumeStore((s) => s.setTemplateMeta);
    const clearTemplateMode = useResumeStore((s) => s.clearTemplateMode);

    const [isLoaded, setIsLoaded] = useState(false);
    const [notFound, setNotFound] = useState(false);
    const isMobileLayout = useEditorMobileLayout();
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [mobilePane, setMobilePane] = useState<"customize" | "preview">("customize");
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const template = await loadTemplateFromDb(id);
            if (cancelled) return;
            if (!template) {
                setNotFound(true);
            }
            setIsLoaded(true);
        })();
        return () => {
            cancelled = true;
        };
    }, [id, loadTemplateFromDb]);

    useEffect(() => {
        return () => {
            // Restore resume mode when leaving the route.
            clearTemplateMode();
        };
    }, [clearTemplateMode]);

    useEffect(() => {
        if (!isLoaded || isTemplateReadOnly) return;
        if (!isDirty || !activeTemplateId) return;
        const timeout = setTimeout(() => {
            saveTemplateToDb();
        }, 400);
        return () => clearTimeout(timeout);
    }, [isLoaded, isDirty, activeTemplateId, isTemplateReadOnly, saveTemplateToDb]);

    if (!isLoaded) {
        return (
            <div className="min-h-screen bg-surface-2 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-strong animate-spin" />
            </div>
        );
    }

    if (notFound || documentMode !== "template" || !templateMeta) {
        return (
            <div className="min-h-screen bg-surface-2 flex flex-col items-center justify-center text-strong gap-3">
                <p className="text-sm text-bright">{t("templateEditor.notFound")}</p>
                <Link
                    href="/dashboard"
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-accent text-surface-2 hover:bg-accent-soft transition-colors"
                >
                    {t("palette.backToDashboard")}
                </Link>
            </div>
        );
    }

    const handleDelete = async () => {
        setConfirmingDelete(false);
        if (!activeTemplateId || isTemplateReadOnly) return;
        await db.templates.delete(activeTemplateId);
        clearTemplateMode();
        router.push("/dashboard");
    };

    const preview = (
        <EditorSurface>
            <ResumePreview paperSizeOverride={paperSize} />
        </EditorSurface>
    );

    return (
        <EditorFrame>
            <EditorHeader
                back={<EditorBackLink href="/dashboard" label={t("palette.backToDashboard")} />}
                title={
                    <>
                        <DocumentTitleInput
                            value={templateMeta.name}
                            placeholder={t("dashboard.untitledTemplate")}
                            label={t("templateEditor.title")}
                            disabled={isTemplateReadOnly}
                            onChange={(name) => setTemplateMeta({ name })}
                        />
                        <SaveStatus
                            state={
                                isTemplateReadOnly ? { kind: "notice", message: t("templateEditor.readOnly"), icon: <Lock className="h-3 w-3 shrink-0" aria-hidden="true" /> }
                                    : isSaving ? { kind: "saving" }
                                        : isDirty ? { kind: "unsaved" }
                                            : lastSavedAt ? { kind: "saved", at: lastSavedAt }
                                                : { kind: "idle" }
                            }
                        />
                    </>
                }
                actions={
                    <>
                        <ThemeToggle />
                        <LanguageSwitcher compact />
                        {!isTemplateReadOnly && (
                            <>
                                <Button variant="outline" size="sm" onClick={() => setConfirmingDelete(true)} aria-label={t("editor.delete")} title={t("editor.delete")}>
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    <span className="hidden sm:inline">{t("editor.delete")}</span>
                                </Button>
                                <Button size="sm" onClick={() => saveTemplateToDb()}>
                                    <Save className="h-4 w-4" aria-hidden="true" /> {t("editor.save")}
                                </Button>
                            </>
                        )}
                    </>
                }
            />

            <div className="px-3 pb-2 sm:px-6">
                <input
                    type="text"
                    value={templateMeta.description}
                    placeholder={t("templateEditor.description")}
                    disabled={isTemplateReadOnly}
                    onChange={(e) => setTemplateMeta({ description: e.target.value })}
                    className="w-full max-w-2xl text-xs text-bright bg-transparent border border-edge rounded-lg px-3 py-2 placeholder:text-faint focus:outline-none focus:border-faint disabled:cursor-not-allowed"
                />
            </div>

            <main className="relative min-h-0 flex-1 overflow-hidden p-3 sm:p-6 sm:pt-2">
                {isMobileLayout ? (
                    <div className="h-full pb-20">
                        {mobilePane === "customize" ? <CustomizeSidebar /> : preview}
                    </div>
                ) : (
                    <Group orientation="horizontal">
                        <Panel defaultSize={35} minSize={25} className="z-10 flex flex-col">
                            <CustomizeSidebar />
                        </Panel>
                        <PanelSeparator />
                        <Panel defaultSize={65} minSize={40} className="flex h-full justify-center">
                            {preview}
                        </Panel>
                    </Group>
                )}
            </main>

            {isMobileLayout && (
                <MobilePaneBar>
                    <MobilePaneButton active={mobilePane === "customize"} onClick={() => setMobilePane("customize")} icon={<SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />} label={t("editor.customizeTab")} />
                    <MobilePaneButton active={mobilePane === "preview"} onClick={() => setMobilePane("preview")} icon={<FileText className="h-3.5 w-3.5 shrink-0" />} label={t("editor.preview")} />
                </MobilePaneBar>
            )}

            <ConfirmModal
                open={confirmingDelete}
                title={t("templateEditor.deleteConfirm")}
                description={t("templateEditor.deleteDescription", { name: templateMeta.name || t("dashboard.untitledTemplate") })}
                confirmLabel={t("editor.delete")}
                destructive
                onConfirm={() => void handleDelete()}
                onCancel={() => setConfirmingDelete(false)}
            />
        </EditorFrame>
    );
}

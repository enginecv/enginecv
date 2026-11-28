"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Copy, Link2, PenLine, Plus, Trash2, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CvPickerDialog } from "@/components/dashboard/CvPickerDialog";
import { DASHBOARD_CONTENT_CLASS, DASHBOARD_NAV_CLASS } from "@/components/dashboard/layout";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { useTranslation } from "@/lib/i18n";
import { loadCv } from "@/lib/letters/store";
import { renderSignatureHtml } from "@/lib/signatures/render";
import { resolveSignature } from "@/lib/signatures/resolve";
import type { EmailSignature } from "@/lib/signatures/schema";
import { createSignature, deleteSignature, duplicateSignature, listSignatures, restoreSignature } from "@/lib/signatures/store";
import { SignatureFrame } from "./SignatureFrame";

const UNDO_WINDOW_MS = 8000;

function ActionButton({ icon: Icon, label, onClick, testId, danger = false }: { icon: LucideIcon; label: string; onClick: () => void; testId: string; danger?: boolean }) {
    return (
        <button type="button" onClick={onClick} aria-label={label} title={label} data-testid={testId} className={`flex h-8 w-8 items-center justify-center rounded-lg border border-edge text-faint transition-colors hover:border-faint ${danger ? "hover:text-danger" : "hover:text-strong"}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
    );
}

/** One signature: a live thumbnail of the signature itself, its name, what it follows, and its actions. */
function SignatureCard({ signature, cvLabel, onOpen, onDuplicate, onDelete }: { signature: EmailSignature; cvLabel: string | null; onOpen: () => void; onDuplicate: () => void; onDelete: () => void }) {
    const { t } = useTranslation();
    const cv = useLiveQuery(() => loadCv(signature.cvId), [signature.cvId]);
    const title = signature.title.trim() || t("signatures.untitled");
    const html = cv === undefined ? null : renderSignatureHtml(resolveSignature(signature, cv), { iconOrigin: window.location.origin });
    return (
        <article data-testid="signature-card" data-signature-id={signature.id} className="group relative flex h-full flex-col rounded-2xl border border-edge bg-surface-4/80 p-4 transition-all duration-300 hover:border-accent/30 hover:bg-surface-5">
            {/* Mail apps show signatures on white, so the thumbnail does too, in either app theme. */}
            <div className="relative h-36 overflow-hidden rounded-xl border border-edge bg-white p-4" aria-hidden="true">
                {html ? <SignatureFrame html={html} title={title} interactive={false} /> : <Skeleton className="h-full w-full" />}
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent" />
            </div>
            <div className="mt-3 min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-strong">
                    <button type="button" onClick={onOpen} aria-label={t("signatures.openNamed", { name: title })} className="max-w-full truncate text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-accent">{title}</button>
                </h3>
                <p className="mt-1 flex min-w-0 items-center gap-1.5 truncate text-sm text-mid" data-testid="signature-card-source">
                    {cvLabel ? <><Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{t("signatures.followsCv", { cv: cvLabel })}</> : t("signatures.standaloneLabel")}
                </p>
                <p className="mt-2 text-xs text-faint">{t("dashboard.letters.updated", { date: new Date(signature.updatedAt).toLocaleDateString() })}</p>
            </div>
            <div className="relative z-10 mt-3 flex items-center gap-1.5 border-t border-edge pt-3">
                <ActionButton icon={Copy} label={t("signatures.duplicate")} onClick={onDuplicate} testId="signature-action-duplicate" />
                <span className="flex-1" />
                <ActionButton icon={Trash2} label={t("signatures.delete")} onClick={onDelete} testId="signature-action-delete" danger />
            </div>
        </article>
    );
}

/** The Signatures tab: every email signature, each following a CV or standing alone. */
export function SignaturesTab({ gridClass = "grid-cols-1 md:grid-cols-2 xl:grid-cols-3", navLead, navTrail }: {
    gridClass?: string;
    /** Left end of the toolbar (the sidebar trigger on narrow screens). */
    navLead?: ReactNode;
    /** Right end of the toolbar (theme and language controls). */
    navTrail?: ReactNode;
}) {
    const { t } = useTranslation();
    const router = useRouter();
    const signatures = useLiveQuery(() => listSignatures(), []);
    const cvs = useLiveQuery(async () => (await db.resumes.toArray()).map((row) => ({ id: row.id as string, label: row.meta?.title?.trim() || row.basics?.name?.trim() || t("dashboard.untitled"), resume: row, detail: row.basics?.headline?.trim() || undefined })), [t]);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<EmailSignature | null>(null);
    const [undoRow, setUndoRow] = useState<EmailSignature | null>(null);
    const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (undoTimer.current) clearTimeout(undoTimer.current);
    }, []);

    const create = async (cvId: string | null): Promise<boolean> => {
        setBusy(true);
        setError(false);
        try {
            const signature = await createSignature({ cvId });
            router.push(`/signatures/${signature.id}?themes`);
            return true;
        } catch (cause) {
            console.error("[EngineCV] Could not create an email signature.", cause);
            setError(true);
            return false;
        } finally {
            setBusy(false);
        }
    };

    const startNew = () => {
        if (!cvs) return;
        // With no CV there is nothing to choose: start a standalone one.
        if (cvs.length === 0) void create(null);
        else setPicking(true);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        const row = await deleteSignature(deleteTarget.id);
        setDeleteTarget(null);
        if (!row) return;
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndoRow(row);
        undoTimer.current = setTimeout(() => setUndoRow(null), UNDO_WINDOW_MS);
    };

    const undoDelete = async () => {
        if (!undoRow) return;
        await restoreSignature(undoRow);
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndoRow(null);
    };

    const nav = (
        <nav className={DASHBOARD_NAV_CLASS} data-testid="signatures-nav">
            <div className="relative mx-auto flex h-full w-full max-w-7xl items-center gap-2 px-4 py-3 sm:px-6 md:py-0 lg:px-8">
                {navLead}
                <div className="ml-auto flex items-center gap-2">
                    {cvs && (
                        <button type="button" onClick={startNew} disabled={busy} data-testid="signature-new" title={t("signatures.new")} aria-label={t("signatures.new")} className="flex h-10 items-center gap-2 rounded-xl bg-accent px-3 text-sm font-medium text-surface-2 transition-colors hover:bg-accent-soft disabled:opacity-60">
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">{t("signatures.new")}</span>
                        </button>
                    )}
                    {navTrail}
                </div>
            </div>
        </nav>
    );

    const cvLabel = (id: string | null) => (id ? cvs?.find((cv) => cv.id === id)?.label ?? null : null);
    const deleteName = deleteTarget ? deleteTarget.title.trim() || t("signatures.untitled") : "";

    return (
        <>
            {nav}
            <div className={`${DASHBOARD_CONTENT_CLASS} space-y-6 pt-8`} data-testid="signatures-tab">
                {error && !picking && <p role="alert" className="text-sm text-danger" data-testid="signatures-error">{t("signatures.createError")}</p>}
                {signatures === undefined || cvs === undefined ? (
                    <div className={`grid ${gridClass} gap-5`} data-testid="signatures-loading">
                        {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-60 w-full rounded-2xl" />)}
                    </div>
                ) : signatures.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-[1.25rem] border border-dashed border-edge p-10 text-center text-faint" data-testid="signatures-empty">
                        <PenLine className="h-8 w-8" aria-hidden="true" />
                        <p className="text-sm font-medium text-strong">{t("signatures.empty")}</p>
                        <p className="max-w-md text-xs">{t(cvs.length > 0 ? "signatures.emptyHint" : "signatures.emptyHintNoCv")}</p>
                        <button type="button" onClick={startNew} disabled={busy} data-testid="signatures-empty-create" className="mt-2 rounded-xl border border-edge bg-surface-4 px-4 py-2 text-sm font-bold text-strong hover:border-faint">{t("signatures.new")}</button>
                    </div>
                ) : (
                    <div className={`grid ${gridClass} gap-5`}>
                        {signatures.map((signature) => (
                            <SignatureCard
                                key={signature.id}
                                signature={signature}
                                cvLabel={cvLabel(signature.cvId)}
                                onOpen={() => router.push(`/signatures/${signature.id}`)}
                                onDuplicate={() => void duplicateSignature(signature.id, t("signatures.copyName", { name: signature.title.trim() || t("signatures.untitled") }))}
                                onDelete={() => setDeleteTarget(signature)}
                            />
                        ))}
                    </div>
                )}

                {undoRow && (
                    <div role="status" className="fixed bottom-6 left-1/2 z-[210] flex -translate-x-1/2 items-center gap-4 rounded-xl border border-edge bg-surface-4 px-4 py-3 shadow-2xl" data-testid="signature-undo">
                        <span className="text-sm text-strong">{t("signatures.deleted")}</span>
                        <button type="button" onClick={() => void undoDelete()} data-testid="signature-undo-button" className="text-sm font-bold text-accent hover:underline">{t("dashboard.letters.undo")}</button>
                    </div>
                )}

                {picking && cvs && (
                    <CvPickerDialog
                        cvs={cvs}
                        busy={busy}
                        error={error}
                        testIdPrefix="signatures-cv"
                        copy={{ title: t("signatures.pick.title"), hint: t("signatures.pick.hint"), noCv: t("signatures.pick.noCv"), noCvHint: t("signatures.pick.noCvHint"), create: t("signatures.pick.create"), error: t("signatures.createError") }}
                        onClose={() => { setPicking(false); setError(false); }}
                        onPick={(cvId) => void create(cvId).then((created) => { if (created) setPicking(false); })}
                    />
                )}

                <ConfirmModal
                    open={!!deleteTarget}
                    title={t("signatures.deleteTitle")}
                    description={t("signatures.deleteConfirm", { name: deleteName })}
                    confirmLabel={t("signatures.delete")}
                    destructive
                    onConfirm={() => void confirmDelete()}
                    onCancel={() => setDeleteTarget(null)}
                />
            </div>
        </>
    );
}

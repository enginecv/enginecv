"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Link2, Loader2, Mail, Plus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { CvChoiceGrid, type CvChoice } from "@/components/letters/CvChoiceGrid";
import { RepointDialog } from "@/components/letters/RepointDialog";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DeleteDocumentDialog } from "@/components/workspace/DeleteDocumentDialog";
import { useHasWorkspaceFile } from "@/components/workspace/useHasWorkspaceFile";
import { useTrackerUsageNote } from "@/components/jobs/useTrackerUsage";
import { retireBeforeDelete } from "@/lib/workspace/controller";
import type { RetireChoice } from "@/lib/workspace/lifecycle";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { useTranslation } from "@/lib/i18n";
import type { LetterDocument } from "@/lib/letters/schema";
import type { Resume } from "@/lib/schema";
import { pageOf } from "@/lib/letters/paging";
import { LETTER_FILE_ACCEPT, LetterReadError, readLetterFile, type LetterFileRead, type LetterReadFailure } from "@/lib/letters/read-letter-file";
import { createLetterRecord, createStandaloneLetterRecord, deleteLetter, duplicateLetter, importLetterRecord, listLetters, repointLetter, restoreLetter } from "@/lib/letters/store";
import { FileDropOverlay, useFileDrop } from "./file-drop";
import { LetterCard, letterDisplayTitle } from "./LetterCard";
import { LiveResumeThumbnail } from "./LiveResumeThumbnail";
import { DensityToggle, Pager } from "./ListControls";
import { NavSearch } from "./NavSearch";
import { DASHBOARD_CONTENT_CLASS, DASHBOARD_NAV_CLASS, DASHBOARD_TOOLBAR_CLASS, TOOLBAR_BUTTON_CLASS, TOOLBAR_PRIMARY_CLASS } from "./layout";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const UNDO_WINDOW_MS = 8000;
type Density = "large" | "normal" | "compact";

/** Two rows of cards at the widest layout; a longer group opens on its own page behind "Show all". */
const COLLAPSED_LETTERS: Record<Density, number> = { large: 4, normal: 6, compact: 8 };
/** Letters per page once one group is open, so even hundreds of letters render a bounded number of cards. */
const FOCUSED_LETTERS: Record<Density, number> = { large: 12, normal: 18, compact: 24 };
/** CV groups (each with a CV preview) per page of the overview. */
const GROUPS_PER_PAGE = 5;

type CvOption = CvChoice;

const groupKey = (group: LetterGroup) => (group.standalone ? "standalone" : (group.cvId ?? "none"));

/** Stands in for the CV id of letters written without one, so they get a group of their own. */
const STANDALONE_KEY = "__standalone__";
const NO_CV = "__no-cv__";

interface LetterGroup {
    cvId: string | null;
    /** Letters written without a CV; not the same as letters whose CV was deleted. */
    standalone?: boolean;
    resume?: Resume;
    title: string;
    letters: LetterDocument[];
}

/** A letter file that was read and waits for the person to choose its CV. */
interface PendingImport extends LetterFileRead {
    fileName: string;
}

const READ_ERROR_KEYS: Record<Exclude<LetterReadFailure, "cv-file">, string> = {
    unsupported: "dashboard.letters.importError.unsupported",
    "no-text": "dashboard.letters.importError.noText",
    encrypted: "dashboard.letters.importError.encrypted",
    "too-long": "dashboard.letters.importError.tooLong",
    unreadable: "dashboard.letters.importError.unreadable",
};

/** What was found in the file, and the text that gets no place in the letter. */
function ImportSummary({ content, leftOut }: LetterFileRead) {
    const { t } = useTranslation();
    const rows = [
        { label: t("letters.subject"), value: content.subject },
        { label: t("letters.salutation"), value: content.salutation },
        { label: t("dashboard.letters.importParagraphs"), value: String(content.paragraphs?.length ?? 0) },
        { label: t("letters.closing"), value: content.closing },
    ];
    return (
        <div className="mt-4 space-y-3 text-sm" data-testid="letter-import-summary">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-edge bg-surface-1 p-3">
                {rows.map((row) => (
                    <div key={row.label} className="contents">
                        <dt className="text-faint">{row.label}</dt>
                        <dd className={`min-w-0 break-words ${row.value ? "text-strong" : "text-faint"}`}>{row.value || t("dashboard.letters.importNotFound")}</dd>
                    </div>
                ))}
            </dl>
            {leftOut.length > 0 && (
                <div className="rounded-xl border border-edge bg-surface-1 p-3" data-testid="letter-import-left-out">
                    <p className="font-medium text-strong">{t("dashboard.letters.importLeftOut")}</p>
                    <p className="mt-1 text-xs leading-relaxed text-mid">{t("dashboard.letters.importLeftOutHint")}</p>
                    <div tabIndex={0} role="region" aria-label={t("dashboard.letters.importLeftOut")} className="mt-2 max-h-28 space-y-2 overflow-y-auto whitespace-pre-line break-words text-xs text-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                        {leftOut.map((block, index) => <p key={index}>{block}</p>)}
                    </div>
                </div>
            )}
        </div>
    );
}

/** Asks which CV a new letter follows; for an imported letter it also shows what was read. */
function CvPickerDialog({ cvs, imported, onPick, onClose, busy, error }: { cvs: CvOption[]; imported?: PendingImport; onPick: (cvId: string | null) => void; onClose: () => void; busy: boolean; error: boolean }) {
    const { t } = useTranslation();
    const [cvId, setCvId] = useState(() => (cvs.find((cv) => cv.id === imported?.content.cv?.id) ?? cvs[0])?.id ?? NO_CV);
    const title = imported ? t("dashboard.letters.importTitle", { name: imported.fileName }) : t("dashboard.letters.pickCv");
    const choices = useMemo<CvOption[]>(() => [...cvs, { id: NO_CV, label: t("dashboard.letters.pickNoCv"), detail: t("dashboard.letters.pickNoCvHint") }], [cvs, t]);
    return (
        <Dialog onClose={onClose} aria-label={title} data-testid="letters-cv-picker" className="flex max-h-[92vh] max-w-2xl flex-col">
            <div className="min-h-0 overflow-y-auto p-6 pb-2">
                <h2 className="break-words text-lg font-semibold text-strong">{title}</h2>
                {imported && (
                    <>
                        <p className="mt-2 text-sm text-mid">{t("dashboard.letters.importHint")}</p>
                        <ImportSummary content={imported.content} leftOut={imported.leftOut} />
                    </>
                )}
                {/* An import with no CVs has nothing to choose: the letter stands on its own. */}
                {(!imported || cvs.length > 0) && (
                    <>
                        {imported && <h3 className="mt-5 text-sm font-semibold text-strong">{t("dashboard.letters.pickCv")}</h3>}
                        <p className="mt-2 text-sm text-mid">{t("dashboard.letters.pickCvHint")}</p>
                        <CvChoiceGrid choices={choices} value={cvId} onChange={setCvId} name="letters-cv" testIdPrefix="letters-cv" />
                    </>
                )}
                {error && <p role="alert" className="mt-3 text-sm text-danger" data-testid="letters-cv-picker-error">{t("dashboard.letters.createError")}</p>}
            </div>
            <div className="flex shrink-0 justify-end gap-2 p-6 pt-4">
                <Button type="button" onClick={onClose} variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" disabled={busy || !cvId} onClick={() => onPick(cvId === NO_CV ? null : cvId)} data-testid="letters-cv-create">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {t(imported ? "dashboard.letters.import" : "dashboard.letters.create")}
                </Button>
            </div>
        </Dialog>
    );
}


/**
 * The Cover Letters tab: letters grouped by the CV they follow, with search, density,
 * and per-letter actions. A letter needs a CV, so with none the person is sent to create one.
 */
export function LettersTab({ onCreateCv, onCvFile, gridClass = "grid-cols-1 md:grid-cols-2 xl:grid-cols-3", density = "normal", onDensityChange, navLead, navTrail, cvFilter = null, onClearCvFilter, importFile = null, onImportFileTaken }: {
    onCreateCv: () => void;
    /** Takes a CV dropped or chosen here to the CV import. */
    onCvFile: (file: File) => void;
    /** Tailwind grid-column classes for the card grid (shared with the other tabs). */
    gridClass?: string;
    density?: Density;
    onDensityChange?: (density: Density) => void;
    /** Limit the list to the letters of one CV (set from a CV card). */
    cvFilter?: string | null;
    onClearCvFilter?: () => void;
    /** A letter file dropped on another tab, to import here. */
    importFile?: File | null;
    onImportFileTaken?: () => void;
    /** Left end of the toolbar (the sidebar trigger on narrow screens). */
    navLead?: ReactNode;
    /** Right end of the toolbar (theme and language controls). */
    navTrail?: ReactNode;
}) {
    const { t, locale } = useTranslation();
    const router = useRouter();
    const letters = useLiveQuery(() => listLetters(), []);
    const cvs = useLiveQuery(async (): Promise<CvOption[]> => {
        const rows = await db.resumes.toArray();
        return rows.map((row) => ({ id: row.id as string, label: row.meta?.title?.trim() || row.basics?.name?.trim() || t("dashboard.untitled"), resume: row, detail: row.basics?.headline?.trim() || undefined }));
    }, [t]);
    const [picking, setPicking] = useState(false);
    const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [groupPage, setGroupPage] = useState(1);
    const [focusPage, setFocusPage] = useState(1);
    /** The one group opened with "Show all" (its group key), or null for the overview. */
    const [focus, setFocus] = useState<string | null>(null);
    const [dialog, setDialog] = useState<{ mode: "repoint" | "duplicate"; letter: LetterDocument } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<LetterDocument | null>(null);
    const deleteUsage = useTrackerUsageNote(deleteTarget?.id);
    const deleteHasFile = useHasWorkspaceFile(deleteTarget?.id);
    const [undoRow, setUndoRow] = useState<LetterDocument | null>(null);
    const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (undoTimer.current) clearTimeout(undoTimer.current);
    }, []);

    const groups = useMemo<LetterGroup[]>(() => {
        if (!letters || !cvs) return [];
        const needle = query.trim().toLowerCase();
        const inScope = cvFilter ? letters.filter((letter) => letter.cvId === cvFilter) : letters;
        const matches = needle
            ? inScope.filter((letter) => [letter.title, letter.company, letter.role, letter.recipient.name].some((field) => field.toLowerCase().includes(needle)))
            : inScope;
        const byId = new Map(cvs.map((cv) => [cv.id, cv.label]));
        const resumeById = new Map(cvs.map((cv) => [cv.id, cv.resume]));
        const grouped = new Map<string | null, LetterDocument[]>();
        for (const letter of matches) {
            const key = letter.standalone ? STANDALONE_KEY : letter.cvId && byId.has(letter.cvId) ? letter.cvId : null;
            grouped.set(key, [...(grouped.get(key) ?? []), letter]);
        }
        const result: LetterGroup[] = [...grouped.entries()]
            .filter(([key]) => key !== null && key !== STANDALONE_KEY)
            .map(([key, items]) => ({ cvId: key, title: byId.get(key as string) ?? "", resume: resumeById.get(key as string), letters: items }))
            .sort((a, b) => a.title.localeCompare(b.title));
        const standalone = grouped.get(STANDALONE_KEY);
        if (standalone) result.push({ cvId: null, standalone: true, title: t("dashboard.letters.standaloneGroup"), letters: standalone });
        const orphans = grouped.get(null);
        if (orphans) result.push({ cvId: null, title: t("dashboard.letters.noCvGroup"), letters: orphans });
        return result;
    }, [letters, cvs, query, cvFilter, t]);

    /** A CV chosen from its card wins over a group opened here. */
    const activeFocus = cvFilter ?? focus;
    const clearFocus = () => {
        setFocus(null);
        setFocusPage(1);
        onClearCvFilter?.();
    };
    const openGroup = (group: LetterGroup) => {
        setFocus(groupKey(group));
        setFocusPage(1);
    };
    const changeQuery = (value: string) => {
        setQuery(value);
        setGroupPage(1);
        setFocusPage(1);
    };

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch {
            setError(t("dashboard.letters.actionError"));
        } finally {
            setBusy(false);
        }
    };

    const readFile = async (file: File) => {
        setBusy(true);
        setError(null);
        try {
            setPendingImport({ ...(await readLetterFile(file)), fileName: file.name });
        } catch (cause) {
            const code = cause instanceof LetterReadError ? cause.code : "unreadable";
            if (code === "cv-file") onCvFile(file);
            else setError(`${file.name}: ${t(READ_ERROR_KEYS[code])}`);
        } finally {
            setBusy(false);
        }
    };
    const dialogOpen = picking || pendingImport !== null || dialog !== null || deleteTarget !== null;
    // Always on: without it, a file dropped beside an open dialog would replace the page.
    const dragging = useFileDrop(true, (file) => {
        if (!dialogOpen && !busy) void readFile(file);
    });
    const fileDragActive = dragging && !dialogOpen;

    const takeImportFile = useEffectEvent((file: File) => {
        onImportFileTaken?.();
        void readFile(file);
    });
    useEffect(() => {
        if (importFile) takeImportFile(importFile);
    }, [importFile]);

    /** Creates a letter and opens it. Returns false (and says why) when it could not be created. */
    const create = async (cvId: string | null): Promise<boolean> => {
        setBusy(true);
        setError(null);
        try {
            const letter = pendingImport
                ? await importLetterRecord(pendingImport.content, cvId, locale)
                : cvId ? await createLetterRecord(cvId) : await createStandaloneLetterRecord({ language: locale });
            router.push(`/letters/${letter.id}`);
            return true;
        } catch (cause) {
            console.error("[EngineCV] Could not create a cover letter.", cause);
            setError(t("dashboard.letters.createError"));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const startNew = () => {
        if (!cvs) return;
        // With no CV there is nothing to choose: write a standalone letter.
        if (cvs.length === 0) void create(null);
        else setPicking(true);
    };

    const confirmDelete = async (fileChoice: RetireChoice = "keep-file") => {
        if (!deleteTarget) return;
        await retireBeforeDelete(deleteTarget.id, fileChoice).catch(() => undefined);
        const row = await deleteLetter(deleteTarget.id);
        setDeleteTarget(null);
        if (!row) return;
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndoRow(row);
        undoTimer.current = setTimeout(() => setUndoRow(null), UNDO_WINDOW_MS);
    };

    const undoDelete = async () => {
        if (!undoRow) return;
        await restoreLetter(undoRow);
        if (undoTimer.current) clearTimeout(undoTimer.current);
        setUndoRow(null);
    };

    /** The toolbar every dashboard tab has, then the tab's content in the shared page column. */
    const frame = (content: ReactNode, controls?: ReactNode) => (
        <>
            <nav className={DASHBOARD_NAV_CLASS} data-testid="letters-nav">
                <div className={DASHBOARD_TOOLBAR_CLASS}>
                    {navLead}
                    {controls}
                    <div className="ml-auto flex items-center gap-2">
                        {cvs && (
                            <label title={t("dashboard.letters.import")} className={`${TOOLBAR_BUTTON_CLASS} cursor-pointer focus-within:ring-2 focus-within:ring-accent ${busy ? "pointer-events-none opacity-50" : ""}`}>
                                <Upload className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden xl:inline" aria-hidden="true">{t("dashboard.import")}</span>
                                <input
                                    type="file"
                                    accept={LETTER_FILE_ACCEPT}
                                    disabled={busy}
                                    aria-label={t("dashboard.letters.import")}
                                    className="sr-only"
                                    data-testid="letters-import-input"
                                    onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        event.target.value = "";
                                        if (file) void readFile(file);
                                    }}
                                />
                            </label>
                        )}
                        {cvs && (
                            <button type="button" onClick={startNew} disabled={busy} data-testid="letter-new" title={t("dashboard.letters.new")} aria-label={t("dashboard.letters.new")} className={TOOLBAR_PRIMARY_CLASS}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">{t("dashboard.letters.new")}</span>
                            </button>
                        )}
                        {navTrail}
                    </div>
                </div>
            </nav>
            <div className={`${DASHBOARD_CONTENT_CLASS} pt-8`}>{content}</div>
            {fileDragActive && <FileDropOverlay title={t("dashboard.letters.dropOverlay")} hint={t("dashboard.letters.dropOverlayHint")} />}
        </>
    );

    if (letters === undefined || cvs === undefined) {
        return frame(
            <div className={`grid ${gridClass} gap-5`} data-testid="letters-loading">
                {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-36 w-full rounded-2xl" />)}
            </div>,
        );
    }

    const focusedGroup = activeFocus ? groups.find((group) => groupKey(group) === activeFocus) : undefined;
    const groupsPageData = pageOf(groups, groupPage, GROUPS_PER_PAGE);
    const focusData = focusedGroup ? pageOf(focusedGroup.letters, focusPage, FOCUSED_LETTERS[density]) : null;
    const shownGroups = activeFocus ? (focusedGroup ? [focusedGroup] : []) : groupsPageData.items;
    /** Cards drawn for a group: a page of them when it is open, else the first two rows. */
    const lettersShown = (group: LetterGroup) => (focusData && group === focusedGroup ? focusData.items : group.letters.slice(0, COLLAPSED_LETTERS[density]));

    const dialogName = deleteTarget ? letterDisplayTitle(deleteTarget, t("letters.editor.untitled")) : "";

    const controls = (
        <>
            {letters.length > 0 && (
                <NavSearch value={query} onChange={changeQuery} placeholder={t("dashboard.letters.search")} testId="letters-search" />
            )}
            {onDensityChange && letters.length > 0 && (
                <DensityToggle value={density} onChange={onDensityChange} testId="letters-density" />
            )}
        </>
    );

    return frame(
        <div className="space-y-6" data-testid="letters-tab">
            {activeFocus && (
                <div className="flex items-center gap-2 text-sm text-mid" data-testid="letters-filter">
                    <span>{t("dashboard.letters.filteredBy", { cv: focusedGroup?.title ?? cvs.find((cv) => cv.id === activeFocus)?.label ?? "" })}</span>
                    <Button type="button" onClick={clearFocus} data-testid="letters-filter-clear" variant="secondary" size="xs">{t("dashboard.letters.clearFilter")}</Button>
                </div>
            )}

            {error && <p role="alert" className="text-sm text-danger" data-testid="letters-error">{error}</p>}

            {letters.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-[1.25rem] border border-dashed border-edge p-10 text-center text-faint" data-testid="letters-empty">
                    <Mail className="h-8 w-8" aria-hidden="true" />
                    <p className="text-sm font-medium text-strong">{t("dashboard.letters.empty")}</p>
                    <p className="max-w-md text-xs">{t(cvs.length === 0 ? "dashboard.letters.emptyHintNoCv" : "dashboard.letters.emptyHint")}</p>
                    <p className="max-w-md text-xs" data-testid="letters-drop-hint">{t("dashboard.letters.dropHint")}</p>
                    {cvs.length === 0 && (
                        <Button type="button" onClick={onCreateCv} data-testid="letters-create-cv" variant="secondary" className="mt-2">{t("dashboard.letters.createCv")}</Button>
                    )}
                </div>
            ) : shownGroups.length === 0 ? (
                <div className="rounded-[1.25rem] border border-dashed border-edge p-10 text-center text-sm text-faint" data-testid="letters-no-match">
                    {t("dashboard.letters.noMatch", { query })}
                </div>
            ) : (
                shownGroups.map((group) => (
                    <section key={groupKey(group)} data-testid={`letters-group-${groupKey(group)}`} aria-label={group.title} className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-strong">
                            {group.title}
                            <span className="rounded-md bg-surface-1 px-1.5 py-0.5 text-xs font-semibold text-mid" data-testid="letters-group-count">{group.letters.length}</span>
                        </h3>
                        <div className="flex items-start gap-5">
                            {group.resume && group.cvId && (
                                <div className="hidden items-stretch self-start md:sticky md:top-20 md:flex">
                                    <button type="button" onClick={() => router.push(`/editor/${group.cvId}`)} title={t("dashboard.letters.openNamed", { name: group.title })} aria-label={t("dashboard.letters.openNamed", { name: group.title })} data-testid="letter-group-thumb" className="block aspect-[210/297] w-48 shrink-0 xl:w-64 overflow-hidden rounded-md border border-edge bg-white shadow-md transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                                        <span className="pointer-events-none block h-full w-full" aria-hidden="true">
                                            <LiveResumeThumbnail resume={group.resume} />
                                        </span>
                                    </button>
                                    <div className="relative flex w-10 shrink-0 items-center justify-center" aria-hidden="true" data-testid="letter-group-link">
                                        <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-edge-strong" />
                                        <span className="relative flex h-7 w-7 items-center justify-center rounded-full border border-edge bg-surface-4 text-accent shadow-sm">
                                            <Link2 className="h-3.5 w-3.5" />
                                        </span>
                                    </div>
                                </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-4">
                                <div className={`grid ${gridClass} gap-5`}>
                                    {lettersShown(group).map((letter) => (
                                        <LetterCard
                                            key={letter.id}
                                            letter={letter}
                                            needsCv={letter.status === "draft" && group.cvId === null && !letter.standalone}
                                            onOpen={() => router.push(`/letters/${letter.id}`)}
                                            actions={{
                                                onDuplicate: () => void run(async () => {
                                                    // A letter whose CV is gone needs a CV to copy onto: ask which.
                                                    if (!letter.standalone && (!letter.cvId || !cvs.some((cv) => cv.id === letter.cvId))) {
                                                        setDialog({ mode: "duplicate", letter });
                                                        return;
                                                    }
                                                    await duplicateLetter(letter.id, { copyLabel: t("dashboard.copy") });
                                                }),
                                                onDuplicateInto: () => setDialog({ mode: "duplicate", letter }),
                                                onRepoint: () => setDialog({ mode: "repoint", letter }),
                                                onDelete: () => setDeleteTarget(letter),
                                            }}
                                        />
                                    ))}
                                </div>
                                {!activeFocus && group.letters.length > COLLAPSED_LETTERS[density] && (
                                    <Button type="button" onClick={() => openGroup(group)} data-testid="letters-group-toggle" variant="secondary">
                                        {t("dashboard.letters.showAll", { count: group.letters.length })}
                                    </Button>
                                )}
                                {focusData && group === focusedGroup && (
                                    <Pager page={focusData.page} pageCount={focusData.pageCount} onChange={setFocusPage} testId="letters-focus-pager" />
                                )}
                            </div>
                        </div>
                    </section>
                ))
            )}

            {!activeFocus && (
                <Pager page={groupsPageData.page} pageCount={groupsPageData.pageCount} onChange={setGroupPage} testId="letters-groups-pager" />
            )}

            {undoRow && (
                <div role="status" className="fixed bottom-6 left-1/2 z-[210] flex -translate-x-1/2 items-center gap-4 rounded-xl border border-edge bg-surface-4 px-4 py-3 shadow-2xl" data-testid="letter-undo">
                    <span className="text-sm text-strong">{t("dashboard.letters.deleted")}</span>
                    <button type="button" onClick={() => void undoDelete()} data-testid="letter-undo-button" className="text-sm font-semibold text-accent hover:underline">{t("dashboard.letters.undo")}</button>
                </div>
            )}

            {(picking || pendingImport) && (
                <CvPickerDialog
                    cvs={cvs}
                    imported={pendingImport ?? undefined}
                    busy={busy}
                    error={error !== null}
                    onClose={() => { setPicking(false); setPendingImport(null); setError(null); }}
                    onPick={(cvId) => void create(cvId).then((created) => { if (created) { setPicking(false); setPendingImport(null); } })}
                />
            )}

            {dialog && (
                <RepointDialog
                    letter={dialog.letter}
                    cvs={cvs}
                    mode={dialog.mode}
                    busy={busy}
                    onClose={() => setDialog(null)}
                    onConfirm={(cvId) => void run(async () => {
                        if (dialog.mode === "repoint") await repointLetter(dialog.letter.id, cvId);
                        else await duplicateLetter(dialog.letter.id, { cvId, copyLabel: t("dashboard.copy") });
                        setDialog(null);
                    })}
                />
            )}

            {!!deleteTarget && deleteHasFile && (
                <DeleteDocumentDialog
                    name={dialogName}
                    description={[deleteTarget.status === "draft" ? t("dashboard.letters.deleteConfirm", { name: dialogName }) : t("dashboard.letters.deleteConfirmSent", { name: dialogName }), deleteUsage].filter(Boolean).join(" ")}
                    confirmLabel={t("dashboard.letters.deleteLetter")}
                    onConfirm={(choice) => void confirmDelete(choice)}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
            <ConfirmModal
                open={!!deleteTarget && !deleteHasFile}
                title={t("dashboard.letters.deleteTitle")}
                description={[deleteTarget?.status === "draft" ? t("dashboard.letters.deleteConfirm", { name: dialogName }) : t("dashboard.letters.deleteConfirmSent", { name: dialogName }), deleteUsage].filter(Boolean).join(" ")}
                confirmLabel={t("dashboard.letters.deleteLetter")}
                destructive
                onConfirm={() => void confirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>,
        controls,
    );
}

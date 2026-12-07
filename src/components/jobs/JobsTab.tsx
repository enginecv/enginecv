"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ArrowUpDown, Briefcase, Columns3, List, ListFilter, ListTodo, Plus, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { DASHBOARD_CONTENT_CLASS, DASHBOARD_NAV_CLASS, DASHBOARD_TOOLBAR_CLASS, TOOLBAR_BUTTON_CLASS, TOOLBAR_PRIMARY_CLASS } from "@/components/dashboard/layout";
import { ChoiceMenu, ViewToggle } from "@/components/dashboard/ListControls";
import { UndoToast, useUndoSlot } from "@/components/dashboard/UndoToast";
import { NavSearch } from "@/components/dashboard/NavSearch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { APPLICATION_PARAM, urlWithApplication } from "@/lib/dashboard-tab-url";
import { useTranslation } from "@/lib/i18n";
import { listApplications } from "@/lib/jobs/repository";
import { restore, trash } from "@/lib/jobs/operations";
import { APPLICATION_STAGES, type ApplicationStage, type JobApplication } from "@/lib/jobs/schema";
import {
    APPLICATION_SCOPES, APPLICATION_SORTS, DOCUMENT_FILTERS, EMPTY_FILTERS, actionCounts, allTags, filterApplications, groupByStage, hasActiveFilters, sortApplications, summarize,
    type ApplicationFilters, type ApplicationSort,
} from "@/lib/jobs/selectors";
import { useClientPreferencesStore } from "@/lib/preferences/store";
import { AddJobDialog } from "./AddJobDialog";
import { ApplicationDetails } from "./ApplicationDetails";
import { JobBoard } from "./JobBoard";
import { BackupMenu } from "./BackupMenu";
import { JobList } from "./JobList";
import { NextActions } from "./NextActions";
import { useNow, useToday } from "./useToday";
import { useStageChange } from "./useStageChange";
import { BUTTON_CLASS, PRIMARY_BUTTON_CLASS, applicationTitle, runCommand, useCommandError, useStageLabel } from "./shared";

const WIDE_QUERY = "(min-width: 768px)";
const JOB_VIEWS = ["board", "list", "actions"] as const;
const VIEW_ICONS = { board: Columns3, list: List, actions: ListTodo } as const;

/** Board on wide screens, list on narrow ones, until the person picks a view. */
function useIsWide(): boolean {
    return useSyncExternalStore(
        (notify) => {
            const media = window.matchMedia(WIDE_QUERY);
            media.addEventListener("change", notify);
            return () => media.removeEventListener("change", notify);
        },
        () => window.matchMedia(WIDE_QUERY).matches,
        () => true,
    );
}

function toggle<T>(values: readonly T[], value: T): T[] {
    return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function FilterGroup({ legend, children }: { legend: string; children: ReactNode }) {
    return (
        <fieldset className="mb-3">
            <legend className="px-1 pb-1 text-xs font-semibold text-faint">{legend}</legend>
            <div className="flex flex-col">{children}</div>
        </fieldset>
    );
}

function FilterCheck({ label, checked, onChange, testId, type = "checkbox", name }: { label: string; checked: boolean; onChange: () => void; testId: string; type?: "checkbox" | "radio"; name?: string }) {
    return (
        <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-sm text-mid hover:bg-edge/60 hover:text-strong">
            <input type={type} name={name} checked={checked} onChange={onChange} data-testid={testId} className="h-4 w-4" />
            <span className="break-words">{label}</span>
        </label>
    );
}

/**
 * The Job Tracker tab: board, list, search and filters over applications stored in this browser.
 * Nothing here makes a network request; an application opens in a sheet whose id (and only its id)
 * goes into the URL so it can be linked and reopened.
 */
export function JobsTab({ navLead, navTrail }: { navLead?: ReactNode; navTrail?: ReactNode }) {
    const { t, locale } = useTranslation();
    const stageLabel = useStageLabel();
    const searchParams = useSearchParams();
    const applications = useLiveQuery(() => listApplications(), []);
    const storedView = useClientPreferencesStore((state) => state.preferences.dashboard.jobsView);
    const updateSection = useClientPreferencesStore((state) => state.updateSection);
    const isWide = useIsWide();
    const today = useToday();
    const view = storedView === "auto" ? (isWide ? "board" : "list") : storedView;

    const [filters, setFilters] = useState<ApplicationFilters>(EMPTY_FILTERS);
    const [sort, setSort] = useState<ApplicationSort>("updated");
    const [showClosed, setShowClosed] = useState(false);
    const [adding, setAdding] = useState<ApplicationStage | null>(null);
    // Production builds do not re-render useSearchParams after replaceState, so the open id lives here.
    const [openId, setOpenId] = useState<string | null>(() => searchParams?.get(APPLICATION_PARAM) ?? null);
    const [announcement, setAnnouncement] = useState("");

    const announce = useCallback((message: string) => {
        // Cleared first so the same message twice is still read out.
        setAnnouncement("");
        requestAnimationFrame(() => setAnnouncement(message));
    }, []);

    const open = useCallback((id: string | null) => {
        setOpenId(id);
        window.history.replaceState(window.history.state, "", urlWithApplication(window.location, id));
    }, []);

    const visible = useMemo(
        () => (applications ? sortApplications(filterApplications(applications, filters, today), sort, locale, today) : []),
        [applications, filters, sort, locale, today],
    );
    const groups = useMemo(() => groupByStage(visible), [visible]);
    const summary = useMemo(() => summarize(applications ?? []), [applications]);
    // Recomputed with "today" (midnight, focus) and whenever an application changes.
    const now = useNow();
    const counts = useMemo(() => actionCounts(applications ?? [], today, now), [applications, today, now]);
    const tags = useMemo(() => allTags(applications ?? [], locale), [applications, locale]);
    const opened = openId && applications ? applications.find((application) => application.id === openId) : undefined;

    const { requestStage: move, stageDialog } = useStageChange(announce);
    const commandError = useCommandError();
    const trashUndo = useUndoSlot<JobApplication>();

    // Dropping a card on the board's trash: reversible, so no question first, and an undo for a slip.
    const moveToTrash = async (application: JobApplication) => {
        const outcome = await runCommand(application, (current, ctx) => trash(current, ctx));
        announce(outcome.ok ? t("jobs.announce.trashed", { job: applicationTitle(application) }) : commandError(outcome.reason));
        if (outcome.ok) trashUndo.offer(outcome.application);
    };

    const undoTrash = async () => {
        const trashed = trashUndo.item;
        trashUndo.clear();
        if (!trashed) return;
        const outcome = await runCommand(trashed, (current, ctx) => restore(current, ctx));
        announce(outcome.ok ? t("jobs.announce.restored", { job: applicationTitle(trashed) }) : commandError(outcome.reason));
    };

    const filterCount = filters.stages.length + filters.tags.length + filters.documents.length + (filters.scope === "current" ? 0 : 1);
    const effectiveView = filters.scope === "trash" ? "list" : view;

    const controls = (
        <>
            <NavSearch value={filters.query} onChange={(query) => setFilters((current) => ({ ...current, query }))} placeholder={t("jobs.search")} testId="jobs-search" />
            <Popover>
                <PopoverTrigger asChild>
                    <button type="button" className={TOOLBAR_BUTTON_CLASS} aria-label={t("jobs.filters.title", { count: filterCount })} data-testid="jobs-filters">
                        <ListFilter className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden lg:inline">{t("jobs.filters.button")}</span>
                        {filterCount > 0 && <span className="rounded-md bg-accent px-1.5 text-xs font-semibold text-surface-2 tabular-nums">{filterCount}</span>}
                    </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="max-h-[70dvh] w-64 overflow-y-auto p-2">
                    <FilterGroup legend={t("jobs.filters.show")}>
                        {APPLICATION_SCOPES.map((scope) => (
                            <FilterCheck key={scope} type="radio" name="jobs-scope" label={t(`jobs.scope.${scope}`)} checked={filters.scope === scope} onChange={() => setFilters((current) => ({ ...current, scope }))} testId={`jobs-scope-${scope}`} />
                        ))}
                    </FilterGroup>
                    <FilterGroup legend={t("jobs.filters.stage")}>
                        {APPLICATION_STAGES.map((stage) => (
                            <FilterCheck key={stage} label={stageLabel(stage)} checked={filters.stages.includes(stage)} onChange={() => setFilters((current) => ({ ...current, stages: toggle(current.stages, stage) }))} testId={`jobs-filter-stage-${stage}`} />
                        ))}
                    </FilterGroup>
                    <FilterGroup legend={t("jobs.filters.actions")}>
                        <FilterCheck label={t("jobs.filters.dueOnly")} checked={filters.dueOnly} onChange={() => setFilters((current) => ({ ...current, dueOnly: !current.dueOnly }))} testId="jobs-filter-due" />
                    </FilterGroup>
                    <FilterGroup legend={t("jobs.filters.documents")}>
                        {DOCUMENT_FILTERS.map((filter) => (
                            <FilterCheck key={filter} label={t(`jobs.filters.document.${filter}`)} checked={filters.documents.includes(filter)} onChange={() => setFilters((current) => ({ ...current, documents: toggle(current.documents, filter) }))} testId={`jobs-filter-documents-${filter}`} />
                        ))}
                    </FilterGroup>
                    {tags.length > 0 && (
                        <FilterGroup legend={t("jobs.filters.tags")}>
                            {tags.map((tag) => (
                                <FilterCheck key={tag} label={tag} checked={filters.tags.includes(tag)} onChange={() => setFilters((current) => ({ ...current, tags: toggle(current.tags, tag) }))} testId={`jobs-filter-tag-${tag}`} />
                            ))}
                        </FilterGroup>
                    )}
                    {/* Phones have no room for the sort and view controls in the toolbar; they live here instead. */}
                    <div className="sm:hidden">
                        <FilterGroup legend={t("dashboard.sortBy")}>
                            {APPLICATION_SORTS.map((option) => (
                                <FilterCheck key={option} type="radio" name="jobs-sort-narrow" label={t(`jobs.sort.${option}`)} checked={sort === option} onChange={() => setSort(option)} testId={`jobs-sort-narrow-${option}`} />
                            ))}
                        </FilterGroup>
                        <FilterGroup legend={t("jobs.view.label")}>
                            {JOB_VIEWS.map((option) => (
                                <FilterCheck key={option} type="radio" name="jobs-view-narrow" label={t(`jobs.view.${option}`)} checked={view === option} onChange={() => updateSection("dashboard", { jobsView: option })} testId={`jobs-view-narrow-${option}`} />
                            ))}
                        </FilterGroup>
                    </div>
                    <button type="button" disabled={!hasActiveFilters(filters)} onClick={() => setFilters(EMPTY_FILTERS)} className="w-full rounded-lg px-2 py-2 text-sm font-medium text-accent hover:underline disabled:opacity-50" data-testid="jobs-filters-clear">{t("jobs.filters.clear")}</button>
                </PopoverContent>
            </Popover>
            <ChoiceMenu
                value={sort}
                options={APPLICATION_SORTS}
                label={(option) => t(`jobs.sort.${option}`)}
                onChange={setSort}
                title={t("dashboard.sortBy")}
                icon={<ArrowUpDown className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />}
                testId="jobs-sort"
                className="hidden sm:flex"
            />
            <ViewToggle
                value={view}
                options={JOB_VIEWS}
                icons={VIEW_ICONS}
                label={(option) => t(`jobs.view.${option}`)}
                onChange={(option) => updateSection("dashboard", { jobsView: option })}
                title={t("jobs.view.label")}
                testId="jobs-view"
            />
        </>
    );

    let content: ReactNode;
    if (applications === undefined) {
        content = (
            <div className="grid gap-4 md:grid-cols-3" data-testid="jobs-loading" aria-busy="true" aria-label={t("jobs.loading")}>
                {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-40 w-full rounded-2xl" />)}
            </div>
        );
    } else {
        const empty = applications.length === 0;
        content = (
            <>
                {empty && (
                    // The first visit: a short welcome above an empty board, so the columns are already in view.
                    <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-edge bg-surface-1 p-5 sm:flex-row sm:items-center" data-testid="jobs-empty">
                        <Briefcase className="h-8 w-8 shrink-0 text-faint" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                            <h2 className="text-lg font-semibold text-strong">{t("jobs.empty.title")}</h2>
                            <p className="mt-1 text-sm text-mid">{t("jobs.empty.body")}</p>
                        </div>
                        <button type="button" onClick={() => setAdding("saved")} className={PRIMARY_BUTTON_CLASS} data-testid="jobs-empty-add">
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            {t("jobs.empty.add")}
                        </button>
                    </div>
                )}
                <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm" data-testid="jobs-summary">
                    <p className="text-mid"><span className="font-semibold tabular-nums text-strong">{summary.active}</span> {t("jobs.summary.active")}</p>
                    <p className={counts.due > 0 ? "text-warning" : "text-mid"} data-testid="jobs-summary-due"><span className="font-semibold tabular-nums">{counts.due}</span> {t("jobs.summary.due")}</p>
                    <p className="text-mid" data-testid="jobs-summary-interviews"><span className="font-semibold tabular-nums text-strong">{counts.interviewsThisWeek}</span> {t("jobs.summary.interviews")}</p>
                    <p className="text-mid"><span className="font-semibold tabular-nums text-strong">{summary.offers}</span> {t("jobs.summary.offers")}</p>
                    <div className="ml-auto flex items-center gap-4">
                    {summary.trashed > 0 && filters.scope !== "trash" && (
                        <button type="button" onClick={() => setFilters({ ...EMPTY_FILTERS, scope: "trash" })} className="flex items-center gap-1.5 text-mid hover:text-strong" data-testid="jobs-open-trash">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            {t("jobs.trashCount", { count: summary.trashed })}
                        </button>
                    )}
                    <BackupMenu onAnnounce={announce} />
                    </div>
                </div>
                {filters.scope !== "current" && (
                    <p className="mb-4 rounded-xl border border-edge bg-surface-3 px-3 py-2 text-sm text-mid" data-testid="jobs-scope-note">
                        {t(filters.scope === "trash" ? "jobs.scopeNote.trash" : "jobs.scopeNote.archived")}{" "}
                        <button type="button" onClick={() => setFilters((current) => ({ ...current, scope: "current" }))} className="font-medium text-accent hover:underline">{t("jobs.scopeNote.back")}</button>
                    </p>
                )}
                {!empty && visible.length === 0 && (
                    <div className="mb-6 py-6 text-center" data-testid="jobs-no-match">
                        <p className="text-sm text-mid">{t("jobs.noMatch")}</p>
                        {hasActiveFilters(filters) && <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className={`${BUTTON_CLASS} mx-auto mt-4`} data-testid="jobs-no-match-clear">{t("jobs.filters.clear")}</button>}
                    </div>
                )}
                {effectiveView === "actions" ? (
                    <NextActions applications={visible} onOpen={open} onAnnounce={announce} />
                ) : effectiveView === "board" ? (
                    <JobBoard groups={groups} onOpen={open} onMove={move} onTrash={(application) => void moveToTrash(application)} showClosed={showClosed} onToggleClosed={() => setShowClosed((value) => !value)} onAdd={setAdding} />
                ) : visible.length > 0 && (
                    <JobList applications={visible} onOpen={open} onMove={move} />
                )}
            </>
        );
    }

    return (
        <>
            <nav className={DASHBOARD_NAV_CLASS} aria-label={t("jobs.toolbar")} data-testid="jobs-nav">
                <div className={DASHBOARD_TOOLBAR_CLASS}>
                    {navLead}
                    {controls}
                    <div className="ml-auto flex items-center gap-2">
                        <button type="button" onClick={() => setAdding("saved")} className={TOOLBAR_PRIMARY_CLASS} title={t("jobs.add.button")} data-testid="jobs-add">
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden lg:inline">{t("jobs.add.button")}</span>
                            <span className="sr-only lg:hidden">{t("jobs.add.button")}</span>
                        </button>
                        {navTrail}
                    </div>
                </div>
            </nav>
            <div className={`${DASHBOARD_CONTENT_CLASS} pb-16 pt-8`}>
                <h1 className="sr-only">{t("dashboard.tabJobs")}</h1>
                {content}
            </div>
            <p role="status" aria-live="polite" className="sr-only" data-testid="jobs-announcer">{announcement}</p>
            {trashUndo.item && <UndoToast message={t("jobs.announce.trashed", { job: applicationTitle(trashUndo.item) })} undoLabel={t("dashboard.undo")} onUndo={() => void undoTrash()} testId="jobs-trash-undo" />}
            {stageDialog}

            {adding && applications && (
                <AddJobDialog
                    applications={applications}
                    initialStage={adding}
                    onClose={() => setAdding(null)}
                    onCreated={(application) => {
                        setAdding(null);
                        announce(t("jobs.announce.created", { job: applicationTitle(application) }));
                        open(application.id);
                    }}
                    onOpenExisting={(id) => {
                        setAdding(null);
                        open(id);
                    }}
                />
            )}
            {opened && <ApplicationDetails key={opened.id} application={opened} onClose={() => open(null)} onAnnounce={announce} onOpen={open} />}
            {openId && applications && !opened && (
                <div role="alertdialog" aria-labelledby="job-not-found" className="fixed bottom-6 left-1/2 z-[210] flex -translate-x-1/2 items-center gap-4 rounded-xl border border-edge bg-surface-4 px-4 py-3 shadow-2xl" data-testid="job-not-found">
                    <span id="job-not-found" className="text-sm text-strong">{t("jobs.notFound")}</span>
                    <button type="button" onClick={() => open(null)} className="text-sm font-semibold text-accent hover:underline">{t("common.close")}</button>
                </div>
            )}
        </>
    );
}

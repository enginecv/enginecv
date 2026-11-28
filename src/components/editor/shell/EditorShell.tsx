"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Pencil } from "lucide-react";
import { Separator } from "react-resizable-panels";
import { Kbd } from "@/components/ui/kbd";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The building blocks every document editor (CV, cover letter, template) is assembled from, so the
 * header, save status, split view, preview surface and phone pane switcher look and behave the same
 * in all of them. Each editor composes these with its own content and actions.
 */

/** Below this width an editor shows one pane at a time, with a footer to switch between them. */
export const EDITOR_MOBILE_BREAKPOINT = 1024;

/** Whether the editor is in its one-pane phone layout. Follows the window as it resizes. */
export function useEditorMobileLayout(): boolean {
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const update = () => setIsMobile(window.innerWidth < EDITOR_MOBILE_BREAKPOINT);
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);
    return isMobile;
}

/** The full-height page an editor fills. */
export function EditorFrame({ children, testId }: { children: ReactNode; testId?: string }) {
    return (
        <div className="flex h-[100dvh] min-h-screen min-h-[100dvh] flex-col overflow-hidden bg-surface-2 font-sans text-strong print:h-auto print:bg-white print:text-black" data-testid={testId}>
            {children}
        </div>
    );
}

/** The editor's top bar: a back link, the document's name and save state on the left, actions on the right. */
export function EditorHeader({ back, title, actions, className }: { back: ReactNode; title: ReactNode; actions?: ReactNode; className?: string }) {
    return (
        <header className={cn("z-10 flex shrink-0 items-center gap-2 px-3 pt-2 pb-1.5 sm:px-6 print:hidden", className)}>
            <div className="flex min-w-0 flex-1 items-center gap-1.5 lg:gap-2">
                {back}
                <div className="h-5 w-px shrink-0 bg-edge" />
                <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>
            </div>
            {actions && <div className="flex shrink-0 items-center justify-end gap-1">{actions}</div>}
        </header>
    );
}

export function EditorBackLink({ href, label }: { href: string; label: string }) {
    return (
        <Link href={href} aria-label={label} title={label} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-faint transition-colors hover:bg-edge hover:text-strong lg:-ml-1">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
    );
}

/** The document's name, edited in place. It grows with its text up to a cap. */
export function DocumentTitleInput({ value, placeholder, label, onChange, disabled, testId }: {
    value: string;
    placeholder: string;
    /** The accessible name and tooltip. */
    label: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    testId?: string;
}) {
    return (
        <label className={cn("group flex shrink-0 items-center gap-1", disabled ? "cursor-not-allowed" : "cursor-text")} title={label}>
            <input
                type="text"
                value={value}
                placeholder={placeholder}
                aria-label={label}
                disabled={disabled}
                data-testid={testId}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                }}
                className="min-w-0 max-w-[34vw] flex-none truncate border-none bg-transparent p-0 text-sm font-medium text-strong/90 outline-none transition-colors placeholder:text-strong/50 focus:ring-0 group-hover:text-strong disabled:cursor-not-allowed sm:max-w-[16rem]"
                style={{ width: `${Math.max(3, Math.min(18, (value || placeholder).length + 1))}ch` }}
            />
            {!disabled && <Pencil className="pointer-events-none h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />}
        </label>
    );
}

export type SaveStatusState =
    | { kind: "saving" }
    | { kind: "unsaved"; shortcut?: string }
    | { kind: "saved"; at: number | string | Date }
    | { kind: "idle" }
    | { kind: "error"; message: string }
    | { kind: "notice"; message: string; icon?: ReactNode };

/** Where the document's changes stand, next to its name. Announced politely to screen readers. */
export function SaveStatus({ state, testId }: { state: SaveStatusState; testId?: string }) {
    const { t, locale } = useTranslation();
    const base = "flex min-w-0 shrink items-center truncate text-[11px]";
    let content: ReactNode;
    let tone: string;
    switch (state.kind) {
        case "saving":
            tone = "text-info";
            content = <><Loader2 className="mr-1 h-3 w-3 shrink-0 animate-spin" aria-hidden="true" /> {t("dashboard.saving")}</>;
            break;
        case "unsaved":
            tone = "gap-1.5 text-accent";
            content = <><span className="truncate">{t("dashboard.unsaved")}</span>{state.shortcut && <span className="hidden sm:inline-flex"><Kbd>{state.shortcut}</Kbd></span>}</>;
            break;
        case "saved":
            tone = "text-faint";
            content = <span className="hidden truncate sm:inline">{t("dashboard.savedAt", { time: new Date(state.at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) })}</span>;
            break;
        case "idle":
            tone = "text-faint";
            content = <span className="hidden truncate sm:inline">{t("dashboard.allSaved")}</span>;
            break;
        case "error":
            tone = "text-danger";
            content = state.message;
            break;
        case "notice":
            tone = "gap-1 text-info";
            content = <>{state.icon}{state.message}</>;
            break;
    }
    return <span role="status" aria-live="polite" className={cn(base, tone)} data-testid={testId}>{content}</span>;
}

/** The handle between two resizable editor panes. */
export function PanelSeparator() {
    return (
        <Separator className="group flex w-6 cursor-col-resize items-center justify-center bg-transparent transition-colors print:hidden">
            <div className="h-12 w-1.5 rounded-full bg-edge transition-colors group-hover:bg-faint" />
        </Separator>
    );
}

/**
 * The bordered surface a pane's content sits on: the preview, or a side panel such as history.
 * `banner` sits above the clipped content (for notices over the preview).
 */
export function EditorSurface({ children, banner, className, innerClassName, testId }: {
    children: ReactNode;
    banner?: ReactNode;
    className?: string;
    innerClassName?: string;
    testId?: string;
}) {
    return (
        <div className={cn("relative h-full w-full flex-1 rounded-[1rem] border border-edge bg-surface-4 sm:rounded-[1.25rem] print:h-auto print:w-auto print:border-none print:bg-white", className)} data-testid={testId}>
            {banner}
            <div className={cn("absolute inset-0 overflow-hidden rounded-[1rem] sm:rounded-[1.25rem] print:static print:h-auto print:overflow-visible", innerClassName)}>
                {children}
            </div>
        </div>
    );
}

/** The phone layout's footer for switching panes. Holds one MobilePaneButton per pane. */
export function MobilePaneBar({ children }: { children: ReactNode }) {
    const count = Array.isArray(children) ? children.filter(Boolean).length : 1;
    return (
        <div
            className={cn(
                "fixed inset-x-0 bottom-0 z-40 grid shrink-0 items-center gap-2 border-t border-edge bg-surface-2/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 shadow-[0_-12px_30px_rgba(0,0,0,0.28)] backdrop-blur lg:hidden print:hidden",
                count >= 3 ? "grid-cols-3" : "grid-cols-2",
            )}
        >
            {children}
        </div>
    );
}

export function MobilePaneButton({ active, onClick, icon, label, testId }: { active: boolean; onClick: () => void; icon: ReactNode; label: string; testId?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            data-testid={testId}
            data-state={active ? "active" : "inactive"}
            aria-pressed={active}
            // The label hides on very narrow phones; the accessible name stays.
            aria-label={label}
            className={cn(
                "inline-flex h-10 min-w-0 items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-medium transition-all duration-200",
                active ? "border-faint bg-edge text-strong shadow-sm" : "border-edge bg-surface-4 text-faint hover:border-faint hover:text-strong",
            )}
        >
            {icon}
            <span className="min-w-0 truncate max-[374px]:hidden">{label}</span>
        </button>
    );
}

/** The tabs at the top of an editor's side panel (the CV's Content / Customize / JSON). */
export function EditorTabs<T extends string>({ tabs, active, onChange, testIdPrefix }: {
    tabs: readonly { id: T; label: string }[];
    active: T;
    onChange: (tab: T) => void;
    testIdPrefix: string;
}) {
    return (
        <div className="grid shrink-0 gap-2 rounded-[0.875rem] border border-edge bg-surface-1 p-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
            {tabs.map((tab) => {
                const isActive = tab.id === active;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => onChange(tab.id)}
                        data-testid={`${testIdPrefix}-${tab.id}`}
                        aria-label={tab.label}
                        data-state={isActive ? "active" : "inactive"}
                        aria-pressed={isActive}
                        className={cn("min-w-0 rounded-xl py-2 text-sm font-medium transition-all duration-200", isActive ? "bg-edge text-strong shadow-sm" : "text-faint hover:text-strong")}
                    >
                        <span className="block truncate">{tab.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

"use client";

import { ChevronDown, ChevronUp, Plus, Search, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { LinkInput, SOCIAL_NETWORKS, SocialBrandIcon } from "@/components/editor/FormUtils";
import type { SortableItemState } from "@/components/ui/sortable";
import { useTranslation } from "@/lib/i18n";

/**
 * The pieces every list of links and contact details is built from, so the CV's Personal Details and
 * an email signature's links look and work the same: a reorderable card, the link fields with an icon
 * picker, and the searchable "add a network" chips.
 */

/** A link as the CV and signatures store it. `name` is the network ("LinkedIn"); `label` the optional display text. */
export interface CustomLink {
    id: string;
    name: string;
    url: string;
    label: string;
    icon: string;
}

/** A card in a reorderable list: drag handle and title, move up and down, and remove when allowed. */
export function DetailCard({ label, index, count, itemProps, handleProps, isDragging, onMove, onRemove, actions, muted = false, testId, dragTestId, children }: {
    label: string;
    index: number;
    count: number;
    itemProps: SortableItemState["itemProps"];
    handleProps: SortableItemState["handleProps"];
    isDragging: boolean;
    onMove: (direction: "up" | "down") => void;
    /** Omitted for an entry that cannot be removed. */
    onRemove?: () => void;
    /** More buttons before the move buttons (a signature block's column and visibility). */
    actions?: ReactNode;
    /** Dims the title, for an entry that is hidden. */
    muted?: boolean;
    testId?: string;
    dragTestId?: string;
    children?: ReactNode;
}) {
    const { t } = useTranslation();
    const moveButton = "w-7 h-7 rounded-lg border border-edge text-faint hover:text-strong hover:border-faint disabled:opacity-35 disabled:hover:text-faint disabled:hover:border-edge transition-colors flex items-center justify-center";
    return (
        <div
            {...itemProps}
            data-testid={testId}
            className={`bg-surface-1 border rounded-xl p-3 hover:border-faint transition-colors ${isDragging ? "border-accent shadow-lg" : "border-edge"} [&_input]:select-text [&_textarea]:select-text [&_input]:caret-accent [&_textarea]:caret-accent`}
        >
            <div className={`flex items-center justify-between gap-2 ${children ? "mb-3" : ""}`}>
                <div className="flex items-center min-w-0 gap-2">
                    <button
                        type="button"
                        {...handleProps}
                        data-testid={dragTestId}
                        aria-label={t("editor.dragFromHere")}
                        className="w-6 h-6 rounded-md border border-edge text-faint hover:text-strong hover:border-faint cursor-grab active:cursor-grabbing flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        title={t("editor.dragFromHere")}
                    >
                        <span className="grid grid-cols-2 gap-[2px]">
                            {Array.from({ length: 6 }).map((_, dot) => <span key={dot} className="w-[2px] h-[2px] rounded-full bg-current" />)}
                        </span>
                    </button>
                    <span className={`text-sm truncate ${muted ? "text-faint line-through" : "text-strong/90"}`}>{label}</span>
                </div>
                <div className="flex items-center gap-1">
                    {actions}
                    <button type="button" onClick={() => onMove("up")} disabled={index === 0} aria-label={t("editor.moveUp")} className={moveButton}>
                        <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => onMove("down")} disabled={index === count - 1} aria-label={t("editor.moveDown")} className={moveButton}>
                        <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    {onRemove && (
                        <button
                            type="button"
                            aria-label={t("editor.removeField", { name: label })}
                            onClick={onRemove}
                            className="w-7 h-7 rounded-lg border border-edge text-faint hover:text-danger hover:border-danger/60 transition-colors flex items-center justify-center"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>
            {children}
        </div>
    );
}

/** The fields of one link: address, display text and icon. */
export function CustomLinkInput({ link, onChange }: { link: CustomLink; onChange: (patch: Partial<CustomLink>) => void }) {
    return (
        <LinkInput
            label={link.name}
            url={link.url}
            displayLabel={link.label || ""}
            onUrlChange={(url) => onChange({ url })}
            onLabelChange={(label) => onChange({ label })}
            iconValue={link.icon || "auto"}
            onIconChange={(icon) => onChange({ icon })}
            placeholder={link.name === "Website" || link.name === "Portfolio Site" ? "example.com" : `${link.name.toLowerCase()}.com/username`}
        />
    );
}

/** Search and add a network. A network already in the list is offered again only if it is "Website". */
export function SocialLinkAdder({ existing, onAdd }: { existing: readonly string[]; onAdd: (network: string) => void }) {
    const { t } = useTranslation();
    const [search, setSearch] = useState("");
    const available = SOCIAL_NETWORKS
        .filter((network) => network === "Website" || !existing.includes(network))
        .filter((network) => network.toLowerCase().includes(search.toLowerCase()));
    return (
        <div className="space-y-3">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint" />
                <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("editor.search")}
                    aria-label={t("editor.search")}
                    className="w-full bg-surface-1 border border-edge rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-faint transition-colors placeholder:text-faint/50 text-strong"
                />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
                {available.map((network) => (
                    <button
                        key={network}
                        type="button"
                        onClick={() => {
                            onAdd(network);
                            setSearch("");
                        }}
                        data-testid={`add-link-${network}`}
                        className="flex items-center gap-2 px-3.5 py-2 bg-surface-1 border border-edge rounded-xl text-sm hover:bg-edge transition-colors text-faint hover:text-strong"
                    >
                        <Plus className="w-3 h-3" />
                        <SocialBrandIcon name={network} className="w-3 h-3" />
                        {network === "Website" ? t("social.website") : network === "Portfolio Site" ? t("social.portfolio") : network}
                    </button>
                ))}
            </div>
        </div>
    );
}

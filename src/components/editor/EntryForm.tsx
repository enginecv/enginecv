"use client";

import { useTranslation } from "@/lib/i18n";
import { Input, AutocompleteInput, LinkInput } from "./FormUtils";
import { DatePicker } from "@/components/ui/date-picker";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useResumeStore } from "@/lib/store";
import { GetTipsLink } from "./GetTipsLink";
import { MarkdownField } from "./MarkdownField";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export type EntryConfig = {
    titleLabel: string;
    titlePlaceholder: string;
    titleKey: string;
    titleUrlKey?: string;
    titleUrlIconKey?: string;

    subtitleLabel?: string;
    subtitlePlaceholder?: string;
    subtitleKey?: string;

    urlKey?: string;
    urlIconKey?: string;

    locationKey?: string;
    descriptionKey: string;
    descriptionLabel?: string;

    dateMode?: "range" | "single" | "none";
    datePrecision?: "day" | "month" | "year";
    startDateLabel?: string;
    endDateLabel?: string;
    singleDateKey?: string;
    singleDateLabel?: string;
    singleDatePrecision?: "day" | "month" | "year";
    extraFields?: (item: any, onChange: (updated: any) => void) => ReactNode;
};

export function EntryForm({
    item,
    onChange,
    onRemove,
    config,
    sectionId,
    locationSuggestions,
    subtitleSuggestions,
}: {
    item: any;
    onChange: (updated: any) => void;
    onRemove: () => void;
    config: EntryConfig;
    /** Editor section id, so Get Tips can open that section's guide. */
    sectionId?: string;
    locationSuggestions?: string[];
    subtitleSuggestions?: string[];
}) {
    const { t } = useTranslation();
    const cvLanguage = useResumeStore((state) => state.resume.settings?.language || "en");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const descriptionLabelId = useId();

    return (
        <div className={`space-y-5 text-strong relative group bg-surface-1 border border-edge rounded-2xl p-6 shadow-sm`}>
            <ConfirmModal
                open={showDeleteConfirm}
                title={t("editor.deleteEntry")}
                description={t("editor.deleteEntryConfirm", { type: config.titleLabel.split('/')[0].trim().toLowerCase() })}
                confirmLabel={t("editor.delete")}
                destructive={true}
                onCancel={() => setShowDeleteConfirm(false)}
                onConfirm={() => {
                    setShowDeleteConfirm(false);
                    onRemove();
                }}
            />
            <div className="flex items-center justify-end mb-4">
                <div className="flex items-center gap-2">
                    {sectionId ? <GetTipsLink sectionId={sectionId} className="bg-surface-4" /> : null}
                    <button
                        type="button"
                        data-testid="entry-form-visibility"
                        onClick={() => onChange({ ...item, hidden: !item.hidden })}
                        aria-label={item.hidden ? t("editor.showEntry") : t("editor.hideEntry")}
                        title={item.hidden ? t("editor.showEntry") : t("editor.hideEntry")}
                        className={`w-8 h-8 rounded-lg bg-surface-4 border transition-colors flex items-center justify-center shadow-sm ${
                            item.hidden
                                ? "border-faint text-mid hover:text-strong"
                                : "border-edge text-faint hover:text-strong"
                        }`}
                    >
                        {item.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <Button type="button" onClick={() => setShowDeleteConfirm(true)} aria-label={t("editor.deleteEntryAction")} title={t("editor.deleteEntryAction")} variant="secondary" size="icon-sm" className="hover:text-danger">
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {config.titleUrlKey ? (
                <LinkInput
                    label={config.titleLabel}
                    url={item[config.titleUrlKey] || ""}
                    displayLabel={item[config.titleKey] || ""}
                    onUrlChange={(val) => onChange({ ...item, [config.titleUrlKey!]: val })}
                    onLabelChange={(val) => onChange({ ...item, [config.titleKey]: val })}
                    iconValue={config.titleUrlIconKey ? (item[config.titleUrlIconKey] || "auto") : undefined}
                    onIconChange={config.titleUrlIconKey ? ((val) => onChange({ ...item, [config.titleUrlIconKey!]: val })) : undefined}
                    placeholder={config.titlePlaceholder}
                    displayLabelInputProps={{ "data-testid": `entry-input-${config.titleKey}` }}
                />
            ) : (
                <Input
                    label={config.titleLabel}
                    value={item[config.titleKey] || ""}
                    onChange={(e: any) => onChange({ ...item, [config.titleKey]: e.target.value })}
                    placeholder={config.titlePlaceholder}
                    data-testid={`entry-input-${config.titleKey}`}
                />
            )}

            {config.subtitleKey && config.subtitleLabel && (
                <div className="relative group">
                    {config.urlKey ? (
                        <LinkInput
                            label={config.subtitleLabel}
                            url={item[config.urlKey] || ""}
                            displayLabel={item[config.subtitleKey] || ""}
                            onUrlChange={(val) => onChange({ ...item, [config.urlKey!]: val })}
                            onLabelChange={(val) => onChange({ ...item, [config.subtitleKey!]: val })}
                            iconValue={config.urlIconKey ? (item[config.urlIconKey] || "auto") : undefined}
                            onIconChange={config.urlIconKey ? ((val) => onChange({ ...item, [config.urlIconKey!]: val })) : undefined}
                            placeholder={config.subtitlePlaceholder || ""}
                            subtitleSuggestions={subtitleSuggestions}
                            displayLabelInputProps={{ "data-testid": `entry-input-${config.subtitleKey}` }}
                        />
                    ) : (
                        subtitleSuggestions && subtitleSuggestions.length > 0 ? (
                            <AutocompleteInput
                                label={config.subtitleLabel}
                                value={item[config.subtitleKey] || ""}
                                onChange={(val) => onChange({ ...item, [config.subtitleKey!]: val })}
                                placeholder={config.subtitlePlaceholder}
                                suggestions={subtitleSuggestions}
                                data-testid={`entry-input-${config.subtitleKey}`}
                            />
                        ) : (
                            <Input
                                label={config.subtitleLabel}
                                value={item[config.subtitleKey] || ""}
                                onChange={(e: any) => onChange({ ...item, [config.subtitleKey!]: e.target.value })}
                                placeholder={config.subtitlePlaceholder}
                                data-testid={`entry-input-${config.subtitleKey}`}
                            />
                        )
                    )}
                </div>
            )}

            {config.extraFields?.(item, onChange)}

            {config.dateMode === "none" ? null : config.dateMode === "single" ? (
                <DatePicker
                    label={config.singleDateLabel || t("editor.dateLabel")}
                    value={item[config.singleDateKey || "date"] || ""}
                    onChange={(v) => onChange({ ...item, [config.singleDateKey || "date"]: v })}
                    precision={config.singleDatePrecision ?? config.datePrecision ?? "month"}
                    language={cvLanguage}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <DatePicker
                        label={config.startDateLabel ?? t("editor.startDate")}
                        value={item.start || ""}
                        onChange={(v) => onChange({ ...item, start: v })}
                        precision={config.datePrecision ?? "month"}
                        language={cvLanguage}
                    />
                    <DatePicker
                        label={config.endDateLabel ?? t("editor.endDate")}
                        value={item.end || ""}
                        onChange={(v) => onChange({ ...item, end: v })}
                        precision={config.datePrecision ?? "month"}
                        allowPresent
                        language={cvLanguage}
                    />
                </div>
            )}
            {config.locationKey && (
                <AutocompleteInput
                    label={t("editor.locationLabel")}
                    value={item[config.locationKey] || ""}
                    onChange={(val) => onChange({ ...item, [config.locationKey!]: val })}
                    placeholder={t("editor.entryLocationPlaceholder")}
                    suggestions={locationSuggestions || []}
                    data-testid={`entry-input-${config.locationKey}`}
                />
            )}

            {/* Markdown Description Editor */}
            <div className="space-y-2">
                <Label id={descriptionLabelId}>{config.descriptionLabel || t("editor.description")}</Label>
                <MarkdownField
                    value={item[config.descriptionKey] || ""}
                    onChange={(value) => onChange({ ...item, [config.descriptionKey]: value })}
                    labelledBy={descriptionLabelId}
                />
            </div>
        </div>
    );
}

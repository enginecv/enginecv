"use client";

import { Eye, EyeOff, RotateCcw } from "lucide-react";
import { getCustomLinkIcon } from "@/components/editor/preview/preview-constants";
import { CustomLinkInput, DetailCard, SocialLinkAdder, type CustomLink } from "@/components/links/LinkEditing";
import { arrayMove, SortableList } from "@/components/ui/sortable";
import { PaneSection, SelectField, TextAreaField, TextField } from "@/components/letters/fields";
import { SelectField as UiSelectField } from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";
import { createId } from "@/lib/id";
import { detailsFromCv, linksFromCv, type ResolvedSignature } from "@/lib/signatures/resolve";
import { BUTTON_KINDS, DETAIL_KEYS, type DetailKey, type EmailSignature } from "@/lib/signatures/schema";
import type { Resume } from "@/lib/schema";
import { cn } from "@/lib/utils";

type Update = (change: (current: EmailSignature) => EmailSignature) => void;

/** Where the signature's details come from: a CV it follows, or its own. */
export function SourcePane({ signature, cvs, onSource, busy }: {
    signature: EmailSignature;
    cvs: { id: string; label: string }[];
    /** A CV id to follow, or null to keep the details on the signature itself. */
    onSource: (cvId: string | null) => void;
    busy: boolean;
}) {
    const { t } = useTranslation();
    const STANDALONE = "__standalone__";
    const known = signature.cvId === null || cvs.some((cv) => cv.id === signature.cvId);
    return (
        <PaneSection title={t("signatures.section.source")} testId="signature-source-pane">
            <p className="text-xs text-mid">{t(signature.standalone ? "signatures.source.standaloneHint" : "signatures.source.linkedHint")}</p>
            <UiSelectField
                aria-label={t("signatures.section.source")}
                value={signature.cvId && known ? signature.cvId : STANDALONE}
                disabled={busy}
                testId="signature-source"
                onValueChange={(value) => onSource(value === STANDALONE ? null : value)}
                options={[
                    ...cvs.map((cv) => ({ value: cv.id, label: t("signatures.source.followCv", { cv: cv.label }) })),
                    { value: STANDALONE, label: t("signatures.source.standalone") },
                ]}
            />
        </PaneSection>
    );
}

/** Each detail shows what the signature uses. Typing overrides the CV for this signature only; reset follows the CV again. */
export function DetailsPane({ signature, cv, resolved, onChange }: { signature: EmailSignature; cv: Resume | null; resolved: ResolvedSignature; onChange: Update }) {
    const { t } = useTranslation();
    const fromCv = cv && !signature.standalone ? detailsFromCv(cv) : null;

    const setDetail = (key: DetailKey, value: string) =>
        onChange((current) => {
            const overrides = { ...current.detailOverrides };
            // Typing the CV's own value back is the same as not overriding.
            if (fromCv && value === fromCv[key]) delete overrides[key];
            else overrides[key] = value;
            return { ...current, detailOverrides: overrides };
        });
    const reset = (key: DetailKey) =>
        onChange((current) => {
            const overrides = { ...current.detailOverrides };
            delete overrides[key];
            return { ...current, detailOverrides: overrides };
        });
    const toggleHidden = (key: DetailKey) =>
        onChange((current) => ({
            ...current,
            hiddenDetails: current.hiddenDetails.includes(key) ? current.hiddenDetails.filter((entry) => entry !== key) : [...current.hiddenDetails, key],
        }));

    return (
        <PaneSection title={t("signatures.section.details")} testId="signature-details-pane">
            {DETAIL_KEYS.map((key) => {
                const hidden = signature.hiddenDetails.includes(key);
                const value = signature.detailOverrides[key] ?? fromCv?.[key] ?? "";
                // Only a value the CV actually has can be differed from (a CV has no company, for one).
                const differs = fromCv !== null && fromCv[key] !== "" && resolved.sources[key] === "override";
                const hideLabel = t(hidden ? "signatures.detail.show" : "signatures.detail.hide", { field: t(`signatures.field.${key}`) });
                return (
                    <div key={key} className="space-y-1.5">
                        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                            <div className={cn(hidden && "opacity-50")}>
                                <TextField
                                    label={t(`signatures.field.${key}`)}
                                    value={value}
                                    testId={`signature-detail-${key}`}
                                    onChange={(next: string) => setDetail(key, next)}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => toggleHidden(key)}
                                aria-pressed={hidden}
                                aria-label={hideLabel}
                                title={hideLabel}
                                data-testid={`signature-hide-${key}`}
                                className={cn(
                                    "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
                                    hidden ? "border-accent/40 bg-accent/10 text-accent" : "border-edge bg-surface-1 text-faint hover:border-faint hover:text-strong",
                                )}
                            >
                                {hidden ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                            </button>
                        </div>
                        {(hidden || differs) && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                {hidden && <span className="text-faint" data-testid={`signature-hidden-${key}`}>{t("signatures.detail.hidden")}</span>}
                                {differs && (
                                    <>
                                        <span className="rounded-md bg-accent/15 px-1.5 py-0.5 font-medium text-accent" data-testid={`signature-differs-${key}`}>{t("letters.sender.differs")}</span>
                                        <span className="min-w-0 truncate text-faint">{t("letters.sender.cvValue", { value: fromCv[key] || t("letters.sender.empty") })}</span>
                                        <button type="button" onClick={() => reset(key)} data-testid={`signature-reset-${key}`} className="flex items-center gap-1 text-accent hover:underline">
                                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                            {t("letters.sender.reset")}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </PaneSection>
    );
}

/**
 * Profile links, edited with the same cards, fields, icon picker and network chips as the CV's Personal
 * Details. A linked signature shows the CV's links until the person makes a list of its own.
 */
export function LinksPane({ signature, cv, onChange }: { signature: EmailSignature; cv: Resume | null; onChange: Update }) {
    const { t } = useTranslation();
    const following = signature.links === null && !signature.standalone;
    const cvLinks = cv ? linksFromCv(cv) : [];
    const links = signature.links ?? [];

    const setLinks = (next: EmailSignature["links"]) => onChange((current) => ({ ...current, links: next }));
    const editLink = (id: string, patch: Partial<CustomLink>) => setLinks(links.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
    const move = (index: number, direction: "up" | "down") => {
        const target = direction === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= links.length) return;
        setLinks(arrayMove(links, index, target));
    };

    return (
        <PaneSection title={t("signatures.section.links")} testId="signature-links-pane">
            {following ? (
                <>
                    <p className="text-xs text-mid">{t(cvLinks.length > 0 ? "signatures.links.fromCv" : "signatures.links.noneInCv")}</p>
                    {cvLinks.length > 0 && (
                        <ul className="space-y-1.5 rounded-xl border border-edge bg-surface-1 p-3 text-sm" data-testid="signature-cv-links">
                            {cvLinks.map((entry) => {
                                const Icon = getCustomLinkIcon(entry.name, entry.icon);
                                return (
                                    <li key={`${entry.name}-${entry.url}`} className="flex min-w-0 items-center gap-2">
                                        <Icon className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                                        <span className="shrink-0 font-medium text-strong">{entry.label || entry.name}</span>
                                        <span className="truncate text-faint">{entry.url}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <button type="button" onClick={() => setLinks(cvLinks.map((entry) => ({ id: createId(), ...entry })))} data-testid="signature-links-own" className="rounded-lg border border-edge bg-surface-4 px-3 py-1.5 text-xs font-medium text-strong transition-colors hover:border-faint">
                        {t("signatures.links.makeOwn")}
                    </button>
                </>
            ) : (
                <>
                    {links.length > 0 && (
                        <div className="space-y-3">
                            <SortableList items={links} getId={(entry) => entry.id} onReorder={(from, to) => setLinks(arrayMove(links, from, to))} describe={(entry) => entry.label || entry.name}>
                                {(entry, index, { itemProps, handleProps, isDragging }) => (
                                    <DetailCard
                                        label={entry.label || entry.name}
                                        index={index}
                                        count={links.length}
                                        itemProps={itemProps}
                                        handleProps={handleProps}
                                        isDragging={isDragging}
                                        onMove={(direction) => move(index, direction)}
                                        onRemove={() => setLinks(links.filter((link) => link.id !== entry.id))}
                                        testId="signature-link-row"
                                    >
                                        <CustomLinkInput link={entry} onChange={(patch) => editLink(entry.id, patch)} />
                                    </DetailCard>
                                )}
                            </SortableList>
                        </div>
                    )}
                    <SocialLinkAdder existing={links.map((entry) => entry.name)} onAdd={(name) => setLinks([...links, { id: createId(), name, url: "", label: "", icon: "auto" }])} />
                    {!signature.standalone && (
                        <button type="button" onClick={() => setLinks(null)} data-testid="signature-links-follow" className="flex items-center gap-1.5 rounded-lg px-1 py-1.5 text-xs text-accent hover:underline">
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("signatures.links.followCv")}
                        </button>
                    )}
                </>
            )}
        </PaneSection>
    );
}

/** Says why a typed image address will not show, instead of silently dropping it. */
function ImageAddressNote({ value, accepted }: { value: string; accepted: string }) {
    const { t } = useTranslation();
    if (!value.trim() || accepted) return null;
    return <p role="status" className="text-xs text-danger">{t("signatures.image.invalid")}</p>;
}

/** The linked image, banner and call-to-action button. */
export function ExtrasPane({ signature, resolved, onChange }: { signature: EmailSignature; resolved: ResolvedSignature; onChange: Update }) {
    const { t } = useTranslation();
    const set = (patch: Partial<EmailSignature>) => onChange((current) => ({ ...current, ...patch }));
    return (
        <PaneSection title={t("signatures.section.extras")} testId="signature-extras-pane">
            <p className="text-xs text-mid">{t("signatures.image.hint")}</p>
            <div className="space-y-1.5">
                <TextField label={t("signatures.image.url")} value={signature.imageUrl} placeholder={t("signatures.urlPlaceholder")} testId="signature-image-url" onChange={(imageUrl: string) => set({ imageUrl })} />
                <ImageAddressNote value={signature.imageUrl} accepted={resolved.imageUrl} />
            </div>
            <div className="space-y-1.5">
                <TextField label={t("signatures.banner.url")} value={signature.bannerUrl} placeholder={t("signatures.urlPlaceholder")} testId="signature-banner-url" onChange={(bannerUrl: string) => set({ bannerUrl })} />
                <ImageAddressNote value={signature.bannerUrl} accepted={resolved.bannerUrl} />
            </div>
            {resolved.bannerUrl && (
                <TextField label={t("signatures.banner.href")} value={signature.bannerHref} placeholder={t("signatures.urlPlaceholder")} testId="signature-banner-href" onChange={(bannerHref: string) => set({ bannerHref })} />
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SelectField
                    id="signature-button-kind"
                    label={t("signatures.button.kind")}
                    value={signature.button.kind}
                    testId="signature-button-kind"
                    onChange={(kind) => set({ button: { ...signature.button, kind: kind as EmailSignature["button"]["kind"] } })}
                    options={BUTTON_KINDS.map((kind) => ({ value: kind, label: t(`signatures.button.kind.${kind}`) }))}
                />
                <TextField label={t("signatures.button.label")} value={signature.button.label} placeholder={t("signatures.button.placeholder")} testId="signature-button-label" onChange={(label: string) => set({ button: { ...signature.button, label } })} />
                <TextField
                    label={t(`signatures.button.target.${signature.button.kind}`)}
                    value={signature.button.url}
                    placeholder={signature.button.kind === "url" ? t("signatures.urlPlaceholder") : signature.button.kind === "email" ? t("signatures.button.emailPlaceholder") : t("signatures.button.phonePlaceholder")}
                    testId="signature-button-url"
                    onChange={(url: string) => set({ button: { ...signature.button, url } })}
                />
            </div>
        </PaneSection>
    );
}

export function DisclaimerPane({ signature, onChange }: { signature: EmailSignature; onChange: Update }) {
    const { t } = useTranslation();
    return (
        <PaneSection title={t("signatures.section.disclaimer")} testId="signature-disclaimer-pane">
            <TextAreaField
                label={t("signatures.disclaimer.label")}
                value={signature.disclaimer}
                rows={3}
                placeholder={t("signatures.disclaimer.placeholder")}
                testId="signature-disclaimer"
                onChange={(disclaimer) => onChange((current) => ({ ...current, disclaimer }))}
            />
        </PaneSection>
    );
}

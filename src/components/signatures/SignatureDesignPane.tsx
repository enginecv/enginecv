"use client";

import { AlignCenter, AlignLeft, AlignRight, Eye, EyeOff, Palette } from "lucide-react";
import { createElement } from "react";
import { FontPicker } from "@/components/fonts/FontPicker";
import { PaneSection, SelectField, TextField } from "@/components/letters/fields";
import { DetailCard } from "@/components/links/LinkEditing";
import { ChoiceInput } from "@/components/ui/choice-input";
import { ColorSwatch } from "@/components/ui/color-swatch";
import { RangeSlider } from "@/components/ui/range-slider";
import { arrayMove, SortableList } from "@/components/ui/sortable";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTranslation } from "@/lib/i18n";
import { EMAIL_ICON_COLORS, EMAIL_ICON_SHAPES } from "@/lib/icons/link-icons";
import {
    ALIGNMENTS,
    ARRANGEMENTS,
    DETAIL_LABELS,
    DIVIDER_LENGTHS,
    DIVIDER_STYLES,
    ICON_SIZES,
    IMAGE_SHAPES,
    LINK_STYLES,
    VERTICAL_ALIGNMENTS,
    type BlockPlacement,
    type SignatureBlock,
    type SignatureDesign,
} from "@/lib/signatures/design";
import { fontStackFor } from "@/lib/signatures/render";
import { EMAIL_SAFE_FONTS, type EmailSignature } from "@/lib/signatures/schema";
import { SIGNATURE_THEMES } from "@/lib/signatures/themes";
import { cn } from "@/lib/utils";

type Update = (change: (current: EmailSignature) => EmailSignature) => void;

const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-faint";

/** A labelled slider with its value, in the letter form's field style. */
function SliderField({ label, value, min, max, step = 1, suffix = "px", onChange, testId }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (value: number) => void; testId?: string }) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-faint">
                <span>{label}</span>
                <span className="normal-case tracking-normal">{value}{suffix}</span>
            </div>
            <RangeSlider aria-label={label} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} data-testid={testId} />
        </div>
    );
}

/** A labelled colour swatch with its value. */
function ColorField({ label, value, onChange, testId }: { label: string; value: string; onChange: (value: string) => void; testId?: string }) {
    return (
        <div className="space-y-2">
            <span className={labelClass}>{label}</span>
            <div className="flex items-center gap-2">
                <ColorSwatch label={label} value={value} onChange={onChange} testId={testId} />
                <span className="text-xs uppercase text-faint">{value}</span>
            </div>
        </div>
    );
}

/** Each block's own settings, shown in its card. */
function BlockSettings({ block, design, setDesign }: { block: SignatureBlock; design: SignatureDesign; setDesign: (patch: Partial<SignatureDesign>) => void }) {
    const { t } = useTranslation();
    const options = <T extends string>(values: readonly T[], prefix: string) => values.map((value) => ({ value, label: t(`${prefix}.${value}`) }));
    switch (block) {
        case "image":
            return (
                <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField id="sig-image-shape" label={t("signatures.image.shape")} value={design.image.shape} testId="signature-image-shape" onChange={(shape) => setDesign({ image: { ...design.image, shape: shape as SignatureDesign["image"]["shape"] } })} options={options(IMAGE_SHAPES, "signatures.image.shape")} />
                    <SliderField label={t("signatures.block.size")} value={design.image.size} min={48} max={120} step={4} onChange={(size) => setDesign({ image: { ...design.image, size } })} />
                </div>
            );
        case "header":
            return (
                <div className="space-y-3">
                    <SelectField id="sig-header-layout" label={t("signatures.block.arrangement")} value={design.header.layout} onChange={(layout) => setDesign({ header: { layout: layout as SignatureDesign["header"]["layout"] } })} options={options(ARRANGEMENTS, "signatures.arrangement.header")} />
                    <div className="space-y-2">
                        <span className={labelClass}>{t("signatures.block.nameFont")}</span>
                        <FontPicker value={design.nameFont} showInherit inheritLabel={t("signatures.block.sameFont")} onChange={(nameFont) => setDesign({ nameFont })} />
                    </div>
                </div>
            );
        case "details":
            return (
                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <SelectField id="sig-details-layout" label={t("signatures.block.arrangement")} value={design.details.layout} onChange={(layout) => setDesign({ details: { ...design.details, layout: layout as SignatureDesign["details"]["layout"] } })} options={options(ARRANGEMENTS, "signatures.arrangement.details")} />
                        <SelectField id="sig-details-labels" label={t("signatures.block.labels")} value={design.details.labels} testId="signature-detail-labels" onChange={(labels) => setDesign({ details: { ...design.details, labels: labels as SignatureDesign["details"]["labels"] } })} options={options(DETAIL_LABELS, "signatures.labels")} />
                    </div>
                    {design.details.labels === "letter" && (
                        <div className="grid grid-cols-4 gap-2">
                            {(["phone", "email", "website", "address"] as const).map((key) => (
                                <TextField key={key} label={t(`signatures.field.${key === "address" ? "address" : key}`)} value={design.details.letters[key]} onChange={(letter: string) => setDesign({ details: { ...design.details, letters: { ...design.details.letters, [key]: letter.slice(0, 3) } } })} />
                            ))}
                        </div>
                    )}
                    {design.details.labels === "icon" && <p className="text-xs text-faint">{t("signatures.block.iconsFollowLinks")}</p>}
                </div>
            );
        case "divider":
            return (
                <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField id="sig-divider-style" label={t("signatures.block.style")} value={design.divider.style} onChange={(style) => setDesign({ divider: { ...design.divider, style: style as SignatureDesign["divider"]["style"] } })} options={options(DIVIDER_STYLES, "signatures.divider")} />
                    <SelectField id="sig-divider-length" label={t("signatures.block.length")} value={design.divider.length} onChange={(length) => setDesign({ divider: { ...design.divider, length: length as SignatureDesign["divider"]["length"] } })} options={options(DIVIDER_LENGTHS, "signatures.divider")} />
                </div>
            );
        case "links":
            return (
                <div className="space-y-3">
                    <SelectField id="sig-link-style" label={t("signatures.design.linkStyle")} value={design.links.style} testId="signature-link-style" onChange={(style) => setDesign({ links: { ...design.links, style: style as SignatureDesign["links"]["style"] } })} options={options(LINK_STYLES, "signatures.design.linkStyle")} />
                    {design.links.style !== "text" && (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <SelectField id="sig-icon-color" label={t("signatures.design.iconStyle")} value={design.links.iconColor} testId="signature-icon-color" onChange={(iconColor) => setDesign({ links: { ...design.links, iconColor: iconColor as SignatureDesign["links"]["iconColor"] } })} options={options(EMAIL_ICON_COLORS, "signatures.iconColor")} />
                                <SelectField id="sig-icon-shape" label={t("signatures.block.shape")} value={design.links.iconShape} testId="signature-icon-shape" onChange={(iconShape) => setDesign({ links: { ...design.links, iconShape: iconShape as SignatureDesign["links"]["iconShape"] } })} options={options(EMAIL_ICON_SHAPES, "signatures.iconShape")} />
                            </div>
                            <ToggleGroup type="single" value={String(design.links.iconSize)} onValueChange={(value) => value && setDesign({ links: { ...design.links, iconSize: Number(value) as SignatureDesign["links"]["iconSize"] } })} aria-label={t("signatures.block.size")}>
                                {ICON_SIZES.map((size, index) => <ToggleGroupItem key={size} value={String(size)}>{["S", "M", "L"][index]}</ToggleGroupItem>)}
                            </ToggleGroup>
                            <p className="text-xs text-faint">{t("signatures.design.iconsHint")}</p>
                        </>
                    )}
                </div>
            );
        case "button":
            return <p className="text-xs text-faint">{t("signatures.block.buttonHint")}</p>;
    }
}

/** The look: theme, how the blocks are placed, the card behind them, and the text. */
export function DesignPane({ signature, onChange, onBrowseThemes }: { signature: EmailSignature; onChange: Update; onBrowseThemes: () => void }) {
    const { t } = useTranslation();
    const design = signature.design;
    // Any change of look makes the design the person's own; the gallery stops marking a theme.
    const setDesign = (patch: Partial<SignatureDesign>) => onChange((current) => ({ ...current, design: { ...current.design, ...patch, theme: "" } }));
    const setBlocks = (blocks: BlockPlacement[]) => setDesign({ blocks });
    const setBlock = (id: SignatureBlock, patch: Partial<BlockPlacement>) => setBlocks(design.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)));
    const theme = SIGNATURE_THEMES.find((entry) => entry.id === design.theme);
    const alignIcons = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

    return (
        <>
            <PaneSection title={t("signatures.section.theme")} testId="signature-theme-pane">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-surface-1 px-4 py-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-strong">{theme ? t(`signatures.theme.${theme.id}`) : t("signatures.theme.custom")}</p>
                        <p className="text-xs text-faint">{t(theme ? "signatures.theme.currentHint" : "signatures.theme.customHint")}</p>
                    </div>
                    <button type="button" onClick={onBrowseThemes} data-testid="signature-browse-themes" className="flex items-center gap-2 rounded-xl bg-accent px-3 py-2 text-sm font-medium text-surface-2 transition-colors hover:bg-accent-soft">
                        <Palette className="h-4 w-4" aria-hidden="true" />
                        {t("signatures.theme.browse")}
                    </button>
                </div>
            </PaneSection>

            <PaneSection title={t("signatures.section.layout")} testId="signature-layout-pane">
                <div className="flex flex-wrap items-end gap-4">
                    <div className="space-y-2">
                        <span className={labelClass}>{t("signatures.layout.columns")}</span>
                        <ToggleGroup type="single" value={String(design.columns)} onValueChange={(value) => value && setDesign({ columns: Number(value) as 1 | 2 })} aria-label={t("signatures.layout.columns")}>
                            <ToggleGroupItem value="1" data-testid="signature-columns-1">{t("signatures.layout.oneColumn")}</ToggleGroupItem>
                            <ToggleGroupItem value="2" data-testid="signature-columns-2">{t("signatures.layout.twoColumns")}</ToggleGroupItem>
                        </ToggleGroup>
                    </div>
                    <div className="space-y-2">
                        <span className={labelClass}>{t("signatures.layout.align")}</span>
                        <ToggleGroup type="single" value={design.align} onValueChange={(value) => value && setDesign({ align: value as SignatureDesign["align"] })} aria-label={t("signatures.layout.align")}>
                            {ALIGNMENTS.map((align) => (
                                <ToggleGroupItem key={align} value={align} aria-label={t(`signatures.layout.align.${align}`)} title={t(`signatures.layout.align.${align}`)}>
                                    {createElement(alignIcons[align], { className: "h-3.5 w-3.5", "aria-hidden": true })}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </div>
                    {design.columns === 2 && (
                        <div className="space-y-2">
                            <span className={labelClass}>{t("signatures.layout.valign")}</span>
                            <ToggleGroup type="single" value={design.valign} onValueChange={(value) => value && setDesign({ valign: value as SignatureDesign["valign"] })} aria-label={t("signatures.layout.valign")}>
                                {VERTICAL_ALIGNMENTS.map((valign) => <ToggleGroupItem key={valign} value={valign}>{t(`signatures.layout.valign.${valign}`)}</ToggleGroupItem>)}
                            </ToggleGroup>
                        </div>
                    )}
                </div>
                {design.columns === 2 && (
                    <label className="flex items-center gap-2 text-sm text-mid">
                        <ChoiceInput type="checkbox" checked={design.columnDivider} onChange={(event) => setDesign({ columnDivider: event.target.checked })} />
                        {t("signatures.layout.columnDivider")}
                    </label>
                )}
                <p className="text-xs text-mid">{t(design.columns === 2 ? "signatures.layout.blocksHintTwo" : "signatures.layout.blocksHint")}</p>
                <div className="space-y-3" data-testid="signature-blocks">
                    <SortableList items={design.blocks} getId={(block) => block.id} onReorder={(from, to) => setBlocks(arrayMove(design.blocks, from, to))} describe={(block) => t(`signatures.block.${block.id}`)}>
                        {(block, index, { itemProps, handleProps, isDragging }) => (
                            <DetailCard
                                label={t(`signatures.block.${block.id}`)}
                                index={index}
                                count={design.blocks.length}
                                itemProps={itemProps}
                                handleProps={handleProps}
                                isDragging={isDragging}
                                muted={block.hidden}
                                onMove={(direction) => {
                                    const target = direction === "up" ? index - 1 : index + 1;
                                    if (target >= 0 && target < design.blocks.length) setBlocks(arrayMove(design.blocks, index, target));
                                }}
                                testId={`signature-block-${block.id}`}
                                actions={
                                    <>
                                        {design.columns === 2 && (
                                            <ToggleGroup type="single" value={String(block.column)} onValueChange={(value) => value && setBlock(block.id, { column: Number(value) as 0 | 1 })} aria-label={t("signatures.layout.column")} className="mr-1">
                                                <ToggleGroupItem value="0" aria-label={t("signatures.layout.columnLeft")} title={t("signatures.layout.columnLeft")} data-testid={`signature-block-${block.id}-left`}>1</ToggleGroupItem>
                                                <ToggleGroupItem value="1" aria-label={t("signatures.layout.columnRight")} title={t("signatures.layout.columnRight")} data-testid={`signature-block-${block.id}-right`}>2</ToggleGroupItem>
                                            </ToggleGroup>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setBlock(block.id, { hidden: !block.hidden })}
                                            aria-pressed={block.hidden}
                                            aria-label={t(block.hidden ? "signatures.block.show" : "signatures.block.hide", { block: t(`signatures.block.${block.id}`) })}
                                            title={t(block.hidden ? "signatures.block.show" : "signatures.block.hide", { block: t(`signatures.block.${block.id}`) })}
                                            data-testid={`signature-block-${block.id}-toggle`}
                                            className={cn("flex h-7 w-7 items-center justify-center rounded-lg border transition-colors", block.hidden ? "border-accent/40 bg-accent/10 text-accent" : "border-edge text-faint hover:border-faint hover:text-strong")}
                                        >
                                            {block.hidden ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                                        </button>
                                    </>
                                }
                            >
                                {!block.hidden && <BlockSettings block={block.id} design={design} setDesign={setDesign} />}
                            </DetailCard>
                        )}
                    </SortableList>
                </div>
            </PaneSection>

            <PaneSection title={t("signatures.section.card")} testId="signature-card-pane">
                <p className="text-xs text-mid">{t("signatures.card.hint")}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setDesign({ card: { ...design.card, background: "" } })}
                        aria-pressed={!design.card.background}
                        className={cn("rounded-lg border px-2 py-1 text-[10px] transition-colors", !design.card.background ? "border-accent bg-edge text-strong" : "border-edge bg-surface-0 text-faint hover:text-strong")}
                    >
                        {t("signatures.card.none")}
                    </button>
                    <ColorSwatch label={t("signatures.card.background")} value={design.card.background} onChange={(background) => setDesign({ card: { ...design.card, background } })} testId="signature-card-background" />
                    <span className="text-xs uppercase text-faint">{design.card.background || t("signatures.card.none")}</span>
                </div>
                {design.card.background && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <SliderField label={t("signatures.card.padding")} value={design.card.padding} min={0} max={40} step={2} onChange={(padding) => setDesign({ card: { ...design.card, padding } })} />
                        <SliderField label={t("signatures.card.radius")} value={design.card.radius} min={0} max={24} onChange={(radius) => setDesign({ card: { ...design.card, radius } })} />
                    </div>
                )}
            </PaneSection>

            <PaneSection title={t("signatures.section.text")} testId="signature-text-pane">
                <div className="space-y-2" data-testid="signature-font">
                    <span className={labelClass}>{t("signatures.design.font")}</span>
                    <FontPicker
                        value={design.font}
                        onChange={(font) => setDesign({ font })}
                        groups={[{ label: t("signatures.design.mailSafeFonts"), fonts: Object.entries(EMAIL_SAFE_FONTS).map(([name, family]) => ({ name, family })) }]}
                    />
                    <p className="text-xs text-faint" data-testid="signature-font-note">
                        {EMAIL_SAFE_FONTS[design.font]
                            ? t("signatures.design.fontHint")
                            : t("signatures.design.fontFallback", { font: design.font, fallback: fontStackFor(design.font).split(",")[1]?.replace(/'/g, "").trim() ?? "Arial" })}
                    </p>
                </div>
                <SliderField label={t("signatures.design.size")} value={design.fontSize} min={11} max={16} onChange={(fontSize) => setDesign({ fontSize })} testId="signature-font-size" />
                <div className="grid grid-cols-2 gap-3">
                    <ColorField label={t("signatures.design.textColor")} value={design.textColor} onChange={(textColor) => setDesign({ textColor })} testId="signature-textColor" />
                    <ColorField label={t("signatures.design.accentColor")} value={design.accentColor} onChange={(accentColor) => setDesign({ accentColor })} testId="signature-accentColor" />
                </div>
            </PaneSection>
        </>
    );
}

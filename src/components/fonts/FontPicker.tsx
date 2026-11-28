"use client";

import { Check, ChevronDown, Link, Plus, RotateCcw, Type } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { addFontToLibrary, mergeFonts, useFontLibrary, useFontStylesheets, type LinkedFont } from "@/lib/font-library";
import { FONT_ROLES, PRESET_FONTS, type FontRole, type RoleFonts, parseRoleRef, roleRef } from "@/lib/fonts";
import { useTranslation } from "@/lib/i18n";

/**
 * The app's font picker. FontSelect lists the bundled fonts and the added ones; FontImportButton adds
 * one from a Google Fonts link; FontPicker joins them to the app-wide font library, so a font added
 * in any document (CV, letter, signature) can be picked in all of them.
 */

const FONT_ROLE_LABEL_KEYS: Record<FontRole, string> = {
    primary: "customize.fontRolePrimary",
    secondary: "customize.fontRoleSecondary",
    mono: "customize.fontRoleMono",
};

export function FontSelect({
    value,
    customFonts,
    showInherit,
    inheritLabel,
    roleFonts,
    groups,
    onChange
}: {
    value: string,
    customFonts: Array<{ name: string, url: string }>,
    /** Extra named groups listed first (a signature offers the fonts every mail app has). */
    groups?: { label: string, fonts: Array<{ name: string, family: string }> }[],
    showInherit?: boolean,
    inheritLabel?: string,
    // When provided, the dropdown offers "use a global font role" options and
    // renders role-reference values ("var:<role>") with the role's font.
    roleFonts?: RoleFonts | null,
    onChange: (val: string) => void
}) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: PointerEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("pointerdown", handleClickOutside);
        return () => document.removeEventListener("pointerdown", handleClickOutside);
    }, []);

    const isInherited = value === "";
    const activeRole = parseRoleRef(value);
    const customFontNames = customFonts.map(f => f.name);
    const isCustom = customFontNames.includes(value);

    // The font used to visually preview the current selection in the trigger.
    const previewFamily = activeRole && roleFonts ? roleFonts[activeRole] : (isInherited ? undefined : value);
    const triggerLabel = isInherited
        ? (inheritLabel || t("customize.inherit"))
        : activeRole
            ? t(FONT_ROLE_LABEL_KEYS[activeRole])
            : value;

    return (
        <div className="relative mb-3" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="touch-manipulation w-full bg-surface-1 border border-edge rounded-xl px-3 py-2.5 text-sm text-strong focus:outline-none focus:border-faint transition-colors flex items-center justify-between"
                style={{ fontFamily: previewFamily }}
            >
                <span className="truncate pr-2 flex items-center gap-1.5">
                    {triggerLabel}
                    {isInherited && <RotateCcw className="w-3 h-3 text-faint shrink-0" />}
                    {activeRole && <Type className="w-3.5 h-3.5 text-accent shrink-0" />}
                    {isCustom && <Link className="w-3.5 h-3.5 text-accent shrink-0" />}
                </span>
                <ChevronDown className="w-4 h-4 text-faint shrink-0" />
            </button>

            {isOpen && (
                <div className="absolute z-50 top-full left-0 right-0 mt-2 bg-surface-4 border border-edge rounded-xl shadow-xl overflow-hidden py-1 max-h-60 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {showInherit && (
                        <>
                            <button
                                type="button"
                                onClick={() => { onChange(""); setIsOpen(false); }}
                                className="w-full text-left px-3 py-2 text-sm text-strong hover:bg-edge flex items-center justify-between transition-colors"
                            >
                                <span className="flex items-center gap-1.5 text-faint">
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    {inheritLabel || t("customize.inherit")}
                                </span>
                                {isInherited && <Check className="w-4 h-4 text-accent" />}
                            </button>
                            <div className="h-px bg-edge my-1 mx-2" />
                        </>
                    )}
                    {roleFonts && (
                        <>
                            <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-faint">{t("customize.fontRoles")}</div>
                            {FONT_ROLES.map(role => (
                                <button
                                    key={role}
                                    type="button"
                                    onClick={() => { onChange(roleRef(role)); setIsOpen(false); }}
                                    className="w-full text-left px-3 py-2 text-sm text-strong hover:bg-edge flex items-center justify-between transition-colors"
                                    style={{ fontFamily: roleFonts[role] }}
                                >
                                    <span className="flex items-center gap-1.5">
                                        <Type className="w-3.5 h-3.5 text-accent shrink-0" />
                                        {t(FONT_ROLE_LABEL_KEYS[role])}
                                        <span className="text-faint">· {roleFonts[role]}</span>
                                    </span>
                                    {activeRole === role && <Check className="w-4 h-4 text-accent" />}
                                </button>
                            ))}
                            <div className="h-px bg-edge my-1 mx-2" />
                        </>
                    )}
                    {groups?.map(group => (
                        <div key={group.label}>
                            <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-faint">{group.label}</div>
                            {group.fonts.map(font => (
                                <button
                                    key={font.name}
                                    type="button"
                                    onClick={() => { onChange(font.name); setIsOpen(false); }}
                                    className="w-full text-left px-3 py-2 text-sm text-strong hover:bg-edge flex items-center justify-between transition-colors"
                                    style={{ fontFamily: font.family }}
                                >
                                    <span>{font.name}</span>
                                    {value === font.name && <Check className="w-4 h-4 text-accent" />}
                                </button>
                            ))}
                            <div className="h-px bg-edge my-1 mx-2" />
                        </div>
                    ))}
                    {PRESET_FONTS.map(font => (
                        <button
                            key={font}
                            type="button"
                            onClick={() => { onChange(font); setIsOpen(false); }}
                            className="w-full text-left px-3 py-2 text-sm text-strong hover:bg-edge flex items-center justify-between transition-colors"
                            style={{ fontFamily: font }}
                        >
                            <span>{font}</span>
                            {value === font && <Check className="w-4 h-4 text-accent" />}
                        </button>
                    ))}
                    {customFonts.length > 0 && (
                        <>
                            <div className="h-px bg-edge my-1 mx-2" />
                            {customFonts.map(font => (
                                <button
                                    key={font.name}
                                    type="button"
                                    onClick={() => { onChange(font.name); setIsOpen(false); }}
                                    className="w-full text-left px-3 py-2 text-sm text-strong hover:bg-edge flex items-center justify-between transition-colors"
                                    style={{ fontFamily: font.name }}
                                >
                                    <span className="flex items-center gap-1.5">
                                        {font.name}
                                        <Link className="w-3 h-3 text-accent shrink-0" />
                                    </span>
                                    {value === font.name && <Check className="w-4 h-4 text-accent" />}
                                </button>
                            ))}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export function FontImportButton({ onImport }: { onImport: (name: string, url: string) => void }) {
    const { t } = useTranslation();
    const [isImporting, setIsImporting] = useState(false);
    const [importUrl, setImportUrl] = useState("");
    const inputId = useId();
    const noteId = useId();

    if (!isImporting) {
        return (
            <button
                type="button"
                onClick={() => setIsImporting(true)}
                className="text-xs text-accent hover:text-strong transition-colors flex items-center gap-1.5"
            >
                <Plus className="w-3.5 h-3.5" />
                {t("customize.importCustomFont")}
            </button>
        );
    }

    return (
        <div className="bg-surface-1 border border-edge rounded-xl p-3 animate-in fade-in zoom-in-95 duration-200">
            <label htmlFor={inputId} className="text-[10px] font-medium text-faint mb-2 block uppercase tracking-wider">{t("customize.pasteGoogleFontUrl")}</label>
            <div className="flex gap-2">
                <input
                    id={inputId}
                    type="text"
                    aria-describedby={noteId}
                    placeholder="https://fonts.googleapis.com/css2?family=..."
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    className="flex-1 min-w-0 bg-surface-4 border border-edge rounded-lg px-2.5 py-1.5 text-xs text-strong focus:outline-none focus:border-accent transition-colors placeholder:text-faint/50"
                    autoFocus
                />
                <button
                    type="button"
                    onClick={() => {
                        if (importUrl) {
                            const familyMatch = importUrl.match(/family=([^&:]+)/);
                            if (familyMatch && familyMatch[1]) {
                                onImport(familyMatch[1].replace(/\+/g, ' '), importUrl);
                            }
                        }
                        setIsImporting(false);
                        setImportUrl('');
                    }}
                    className="bg-edge hover:bg-accent hover:text-surface-1 text-strong px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0"
                >
                    {t("customize.add")}
                </button>
            </div>
            <p id={noteId} data-testid="custom-font-privacy-note" className="mt-2 text-[11px] leading-4 text-faint">
                {t("customize.customFontPrivacyNote")}
            </p>
        </div>
    );
}

/**
 * A font picker bound to the app-wide library: it offers every added font, loads them so they preview,
 * and adds an imported font to the library before selecting it. `onChange` gets the linked font too
 * when the choice is one, so a document that carries its own fonts (a CV) can keep a copy.
 */
export function FontPicker({ value, onChange, documentFonts = [], showInherit, inheritLabel, roleFonts, groups, allowImport = true }: {
    value: string;
    onChange: (name: string, linked: LinkedFont | null) => void;
    /** Fonts the document already carries, offered even if not in the library. */
    documentFonts?: readonly LinkedFont[];
    showInherit?: boolean;
    inheritLabel?: string;
    roleFonts?: RoleFonts | null;
    groups?: { label: string; fonts: Array<{ name: string; family: string }> }[];
    allowImport?: boolean;
}) {
    const library = useFontLibrary();
    const fonts = mergeFonts(documentFonts, library);
    useFontStylesheets(fonts);
    return (
        <>
            <FontSelect
                value={value}
                customFonts={fonts}
                showInherit={showInherit}
                inheritLabel={inheritLabel}
                roleFonts={roleFonts}
                groups={groups}
                onChange={(name) => onChange(name, fonts.find((font) => font.name === name) ?? null)}
            />
            {allowImport && (
                <FontImportButton
                    onImport={(name, url) => {
                        const font = { name, url };
                        addFontToLibrary(font);
                        onChange(name, font);
                    }}
                />
            )}
        </>
    );
}

"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo } from "react";
import { db } from "@/lib/db";
import { useClientPreferencesStore } from "@/lib/preferences/store";

/** A font added from a stylesheet link (Google Fonts): its family name and the CSS that loads it. */
export interface LinkedFont {
    name: string;
    url: string;
}

/** Only https stylesheets are loaded; anything else is ignored. */
export function isLoadableFontUrl(url: string): boolean {
    try {
        return new URL(url).protocol === "https:";
    } catch {
        return false;
    }
}

/** Fonts by name, first occurrence wins, keeping order. */
export function mergeFonts(...lists: ReadonlyArray<readonly LinkedFont[]>): LinkedFont[] {
    const seen = new Set<string>();
    const merged: LinkedFont[] = [];
    for (const font of lists.flat()) {
        if (!font.name || seen.has(font.name)) continue;
        seen.add(font.name);
        merged.push(font);
    }
    return merged;
}

/** Adds a font to the app-wide library, so every font picker offers it. */
export function addFontToLibrary(font: LinkedFont): void {
    const store = useClientPreferencesStore.getState();
    if (!store.hydrated) store.hydrate();
    const library = useClientPreferencesStore.getState().preferences.fonts.library;
    if (library.some((entry) => entry.name === font.name)) return;
    useClientPreferencesStore.getState().updateSection("fonts", { library: [...library, font] });
}

/**
 * Every added font in the app: the library, plus fonts already added to any CV (before the library
 * existed they were kept per CV), so a font added once can be picked anywhere.
 */
export function useFontLibrary(): LinkedFont[] {
    const hydrated = useClientPreferencesStore((state) => state.hydrated);
    const hydrate = useClientPreferencesStore((state) => state.hydrate);
    const library = useClientPreferencesStore((state) => state.preferences.fonts.library);
    useEffect(() => {
        if (!hydrated) hydrate();
    }, [hydrated, hydrate]);
    const fromCvs = useLiveQuery(async () => {
        const rows = await db.resumes.toArray();
        return rows.flatMap((row) => ((row.settings as { customFonts?: LinkedFont[] } | undefined)?.customFonts ?? []));
    }, []) ?? [];
    return useMemo(() => mergeFonts(library, fromCvs), [library, fromCvs]);
}

/** Loads linked fonts into the page (once each), so pickers and previews can draw them. */
export function useFontStylesheets(fonts: readonly LinkedFont[]): void {
    const key = fonts.map((font) => font.url).join("\n");
    useEffect(() => {
        for (const url of key.split("\n")) {
            if (!url || !isLoadableFontUrl(url)) continue;
            const id = `enginecv-font-${encodeURIComponent(url)}`;
            if (document.getElementById(id)) continue;
            const link = document.createElement("link");
            link.id = id;
            link.rel = "stylesheet";
            link.href = url;
            link.referrerPolicy = "no-referrer";
            document.head.appendChild(link);
        }
    }, [key]);
}

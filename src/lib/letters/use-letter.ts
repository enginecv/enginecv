"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "@/lib/db";
import { useAutosavedRecord, type RecordLoadState, type RecordSaveState } from "@/lib/documents/use-autosaved-record";
import type { Resume } from "@/lib/schema";
import { resolveLetter, type ResolvedLetter } from "./resolve";
import type { LetterDocument } from "./schema";
import { getLetter, loadCv, saveLetter } from "./store";

export type LetterLoadState = RecordLoadState;
export type LetterSaveState = RecordSaveState;

export interface UseLetter {
    loadState: LetterLoadState;
    /** The letter as the person is editing it. */
    letter: LetterDocument | null;
    /** The linked CV right now; null when it does not exist. */
    cv: Resume | null;
    cvLoading: boolean;
    resolved: ResolvedLetter | null;
    saveState: LetterSaveState;
    /** The copy another tab saved, when this tab's save would have overwritten it. */
    conflict: LetterDocument | null;
    update: (change: (current: LetterDocument) => LetterDocument) => void;
    keepMine: () => void;
    loadTheirs: () => void;
    /** Writes any pending edit now (used before leaving or exporting). */
    flush: () => Promise<void>;
}

/**
 * One open letter. The text lives in local state and is saved on a short debounce;
 * the linked CV is read through a live query, so a CV change only ever replaces the
 * derived `resolved` output and never the text being typed.
 */
export function useLetter(letterId: string): UseLetter {
    const { loadState, record: letter, saveState, conflict, update, keepMine, loadTheirs, flush } = useAutosavedRecord<LetterDocument>({
        id: letterId,
        load: getLetter,
        save: async (current, loadedUpdatedAt) => {
            const result = await saveLetter(current, loadedUpdatedAt);
            return result.ok ? { ok: true, record: result.letter } : { ok: false, conflict: result.conflict };
        },
        watch: (id) => db.coverLetters.get(id),
        // The save refreshes what was last read from the CV; the text stays as typed.
        afterSave: (edited, saved) => ({ ...edited, updatedAt: saved.updatedAt, lastResolved: saved.lastResolved }),
    });

    // The CV, followed live. Each result carries the id it was read for: while the letter loads
    // (or is re-pointed) the query briefly still returns the previous id's result, and treating that
    // as "no CV" would flash the missing-CV state and print the cached sender.
    const cvId = letter?.cvId ?? null;
    const cvRead = useLiveQuery(async () => ({ id: cvId, cv: await loadCv(cvId) }), [cvId]);
    const cvCurrent = cvRead !== undefined && cvRead.id === cvId;
    const cv = cvCurrent ? cvRead.cv : null;
    // Only a draft reads its CV; a frozen letter shows its own copy, so it never waits for one.
    const cvLoading = letter !== null && letter.status === "draft" && cvId !== null && !cvCurrent;

    const resolved = useMemo(() => (letter && !cvLoading ? resolveLetter(letter, cv) : null), [letter, cv, cvLoading]);

    return { loadState, letter, cv, cvLoading, resolved, saveState, conflict, update, keepMine, loadTheirs, flush };
}

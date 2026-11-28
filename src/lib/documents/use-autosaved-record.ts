"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useRef, useState } from "react";

const AUTOSAVE_DELAY_MS = 600;

export type RecordLoadState = "loading" | "missing" | "ready";
export type RecordSaveState = "idle" | "saving" | "saved" | "error";

/** A stored document the editor can save: an id, and a timestamp that grows with every save. */
export interface AutosavedRecord {
    id: string;
    updatedAt: number;
}

/** A save either writes, or finds that another tab saved a newer copy first (null when that copy is unreadable). */
export type RecordSaveResult<T> = { ok: true; record: T } | { ok: false; conflict: T | null };

export interface AutosavedRecordOptions<T extends AutosavedRecord> {
    id: string;
    load: (id: string) => Promise<T | null>;
    /** Writes the record unless the stored copy is newer than `loadedUpdatedAt`. */
    save: (record: T, loadedUpdatedAt: number) => Promise<RecordSaveResult<T>>;
    /** Reads the stored row; followed live so another tab's save shows up here. */
    watch: (id: string) => Promise<T | undefined>;
    /** What to take from the saved copy into the one being edited (fields the data layer owns). Defaults to the timestamp. */
    afterSave?: (edited: T, saved: T) => T;
}

export interface AutosavedRecordState<T extends AutosavedRecord> {
    loadState: RecordLoadState;
    /** The record as the person is editing it. */
    record: T | null;
    saveState: RecordSaveState;
    /** The copy another tab saved, when this tab's save would have overwritten it. */
    conflict: T | null;
    update: (change: (current: T) => T) => void;
    keepMine: () => void;
    loadTheirs: () => void;
    /** Writes any pending edit now (used before leaving or exporting). */
    flush: () => Promise<void>;
}

/**
 * One open document, edited in local state and saved on a short debounce. A save never overwrites a
 * newer copy from another tab: it reports a conflict and lets the person keep theirs or load the other.
 * With nothing unsaved here, another tab's save is followed.
 */
export function useAutosavedRecord<T extends AutosavedRecord>({ id, load, save: write, watch, afterSave }: AutosavedRecordOptions<T>): AutosavedRecordState<T> {
    const [loadState, setLoadState] = useState<RecordLoadState>("loading");
    const [record, setRecord] = useState<T | null>(null);
    const [saveState, setSaveState] = useState<RecordSaveState>("idle");
    const [conflict, setConflict] = useState<T | null>(null);

    const recordRef = useRef<T | null>(null);
    const loadedUpdatedAt = useRef(0);
    const dirty = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const saving = useRef<Promise<void> | null>(null);
    /** True from the moment a save starts until its result is known; the database's echo of it is not "another tab". */
    const inFlight = useRef(false);
    // The callers' functions, kept current without restarting effects.
    const io = useRef({ load, write, watch, afterSave });
    useEffect(() => {
        io.current = { load, write, watch, afterSave };
    });

    // First load.
    useEffect(() => {
        let cancelled = false;
        void io.current.load(id).then((found) => {
            if (cancelled) return;
            if (!found) {
                setLoadState("missing");
                return;
            }
            recordRef.current = found;
            loadedUpdatedAt.current = found.updatedAt;
            setRecord(found);
            setLoadState("ready");
        });
        return () => {
            cancelled = true;
        };
    }, [id]);

    const save = useCallback(async () => {
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
        }
        const current = recordRef.current;
        if (!current || !dirty.current) return;
        dirty.current = false;
        inFlight.current = true;
        setSaveState("saving");
        try {
            const result = await io.current.write(current, loadedUpdatedAt.current);
            if (result.ok) {
                loadedUpdatedAt.current = result.record.updatedAt;
                // Keep the person's edits; take only what the data layer owns.
                if (recordRef.current) {
                    const merge = io.current.afterSave ?? ((edited: T, saved: T) => ({ ...edited, updatedAt: saved.updatedAt }));
                    recordRef.current = merge(recordRef.current, result.record);
                }
                setSaveState(dirty.current ? "saving" : "saved");
            } else {
                dirty.current = true;
                setConflict(result.conflict);
                setSaveState("error");
            }
        } catch {
            dirty.current = true;
            setSaveState("error");
        } finally {
            inFlight.current = false;
        }
    }, []);

    const flush = useCallback(async () => {
        await save();
        await saving.current;
    }, [save]);

    const schedule = useCallback(() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            saving.current = save();
        }, AUTOSAVE_DELAY_MS);
    }, [save]);

    const update = useCallback((change: (current: T) => T) => {
        const current = recordRef.current;
        if (!current) return;
        const next = change(current);
        recordRef.current = next;
        dirty.current = true;
        setRecord(next);
        setSaveState("saving");
        schedule();
    }, [schedule]);

    // Save what is pending when the tab is hidden or the editor closes.
    useEffect(() => {
        const onHide = () => void save();
        window.addEventListener("pagehide", onHide);
        document.addEventListener("visibilitychange", onHide);
        return () => {
            window.removeEventListener("pagehide", onHide);
            document.removeEventListener("visibilitychange", onHide);
            void save();
        };
    }, [save]);

    // Another tab (or the dashboard) changed this record and there is nothing unsaved here: follow it.
    const stored = useLiveQuery(() => io.current.watch(id), [id]);
    useEffect(() => {
        if (!stored || dirty.current || inFlight.current || !recordRef.current) return;
        if (stored.updatedAt > loadedUpdatedAt.current) {
            recordRef.current = stored;
            loadedUpdatedAt.current = stored.updatedAt;
            setRecord(stored);
        }
    }, [stored]);

    const keepMine = useCallback(() => {
        if (conflict) loadedUpdatedAt.current = conflict.updatedAt;
        setConflict(null);
        dirty.current = true;
        void save();
    }, [conflict, save]);

    const loadTheirs = useCallback(() => {
        if (!conflict) return;
        recordRef.current = conflict;
        loadedUpdatedAt.current = conflict.updatedAt;
        dirty.current = false;
        setRecord(conflict);
        setConflict(null);
        setSaveState("saved");
    }, [conflict]);

    return { loadState, record, saveState, conflict, update, keepMine, loadTheirs, flush };
}

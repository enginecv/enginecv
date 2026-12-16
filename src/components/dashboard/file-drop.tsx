"use client";

import { Upload } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";

/**
 * Takes a file dropped anywhere on the page while `enabled`. Returns true while one is dragged over it.
 * Keyboard users keep the Import button; dropping is an extra path, not the only one.
 */
export function useFileDrop(enabled: boolean, onFile: (file: File) => void): boolean {
    const [dragging, setDragging] = useState(false);
    const takeFile = useEffectEvent(onFile);

    useEffect(() => {
        if (!enabled) return;
        let depth = 0;
        const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");
        const onEnter = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            depth += 1;
            setDragging(true);
        };
        const onOver = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
        };
        const onLeave = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            depth = Math.max(0, depth - 1);
            if (depth === 0) setDragging(false);
        };
        const onDrop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            depth = 0;
            setDragging(false);
            const file = event.dataTransfer?.files[0];
            if (file) takeFile(file);
        };
        window.addEventListener("dragenter", onEnter);
        window.addEventListener("dragover", onOver);
        window.addEventListener("dragleave", onLeave);
        window.addEventListener("drop", onDrop);
        return () => {
            window.removeEventListener("dragenter", onEnter);
            window.removeEventListener("dragover", onOver);
            window.removeEventListener("dragleave", onLeave);
            window.removeEventListener("drop", onDrop);
            setDragging(false);
        };
    }, [enabled]);

    return dragging;
}

/** Covers the page while a file is dragged over it. */
export function FileDropOverlay({ title, hint }: { title: string; hint: string }) {
    return (
        <div
            aria-hidden="true"
            data-testid="dashboard-drop-overlay"
            className="pointer-events-none fixed inset-0 z-[230] flex items-center justify-center bg-surface-2/80 p-6 backdrop-blur-sm"
        >
            <div className="rounded-2xl border-2 border-dashed border-accent/60 bg-surface-4 px-8 py-10 text-center shadow-2xl">
                <Upload className="mx-auto h-8 w-8 text-accent" />
                <p className="mt-3 text-base font-semibold text-strong">{title}</p>
                <p className="mt-1 text-sm text-dim">{hint}</p>
            </div>
        </div>
    );
}

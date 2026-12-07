"use client";

import { useRef, useState, type ComponentType } from "react";

export interface FileDropZoneProps {
    /** Prefix of the test ids: `${testId}-drop-zone` and `${testId}-file-input`. */
    testId: string;
    icon: ComponentType<{ className?: string }>;
    label: string;
    hint: string;
    browseLabel: string;
    /** The file input's accept attribute. */
    accept: string;
    multiple?: boolean;
    /** Largest total size of the chosen files, in bytes. */
    maxBytes: number;
    onFiles: (files: File[]) => void;
    /** Called instead of onFiles when the selection exceeds maxBytes. */
    onTooLarge: () => void;
}

/** A drop area that also opens the file picker by click or keyboard. */
export function FileDropZone({ testId, icon: Icon, label, hint, browseLabel, accept, multiple = false, maxBytes, onFiles, onTooLarge }: FileDropZoneProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragOver, setDragOver] = useState(false);

    const handleFiles = (list: FileList | null) => {
        const all = Array.from(list ?? []);
        const files = multiple ? all : all.slice(0, 1);
        if (files.length === 0) return;
        if (files.reduce((sum, file) => sum + file.size, 0) > maxBytes) {
            onTooLarge();
            return;
        }
        onFiles(files);
    };

    return (
        <>
            <div
                role="button"
                tabIndex={0}
                data-testid={`${testId}-drop-zone`}
                aria-label={label}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setDragOver(false);
                    handleFiles(event.dataTransfer.files);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                    dragOver ? "border-accent bg-accent/5" : "border-edge bg-surface-1 hover:border-faint"
                }`}
            >
                <Icon className="h-6 w-6 text-accent" />
                <p className="text-sm font-medium text-strong">{label}</p>
                <p className="text-xs text-faint">{hint}</p>
                <span className="rounded-lg border border-edge px-3 py-1.5 text-xs font-medium text-bright">{browseLabel}</span>
            </div>
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                multiple={multiple}
                data-testid={`${testId}-file-input`}
                // Opened through the drop zone button and kept outside it, out of the tab
                // order and accessibility tree, so the button stays the only control.
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
                onChange={(event) => {
                    handleFiles(event.target.files);
                    event.target.value = "";
                }}
            />
        </>
    );
}

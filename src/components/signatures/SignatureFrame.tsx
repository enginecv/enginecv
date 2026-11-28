"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shows signature HTML exactly as it will be pasted, isolated from the app: no scripts, the app's
 * styles stay out, links open in a new tab, and linked images load without telling their host
 * which page asked (no referrer). The frame grows to its content.
 */
export function SignatureFrame({ html, background = "#ffffff", title, className, testId, interactive = true }: {
    html: string;
    background?: string;
    /** The frame's accessible name. */
    title: string;
    className?: string;
    testId?: string;
    /** False for a thumbnail: no clicks, no tab stop. */
    interactive?: boolean;
}) {
    const ref = useRef<HTMLIFrameElement | null>(null);
    const [height, setHeight] = useState(48);

    const measure = useCallback(() => {
        const doc = ref.current?.contentDocument;
        if (!doc?.body) return;
        setHeight(Math.max(24, Math.ceil(doc.body.scrollHeight)));
        // Linked images arrive after the document; measure again as each one does.
        doc.querySelectorAll("img").forEach((image) => {
            if (!image.complete) image.addEventListener("load", () => setHeight(Math.ceil(doc.body.scrollHeight)), { once: true });
        });
    }, []);

    useEffect(() => {
        const frame = ref.current;
        if (!frame) return;
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => measure()) : null;
        observer?.observe(frame);
        return () => observer?.disconnect();
    }, [measure]);

    const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><base target="_blank"><style>html,body{margin:0;padding:0;background:${background};}${interactive ? "" : "html,body{overflow:hidden;}a{pointer-events:none;}"}</style></head><body>${html}</body></html>`;

    return (
        <iframe
            ref={ref}
            title={title}
            srcDoc={doc}
            // allow-same-origin only lets the app measure the content; with no allow-scripts nothing in it can run.
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            onLoad={measure}
            tabIndex={interactive ? undefined : -1}
            aria-hidden={interactive ? undefined : true}
            data-testid={testId}
            className={className}
            style={{ height, width: "100%", border: 0, display: "block", background, pointerEvents: interactive ? undefined : "none" }}
        />
    );
}

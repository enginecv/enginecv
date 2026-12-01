/**
 * "Go to" from the preview lands on the exact editor control, not just its section.
 *
 * The preview tags a clicked element with `data-nav-target`, the editor tags the
 * control that edits it with the same value in `data-edit-target`, and
 * revealEditTarget scrolls to it, outlines it briefly and focuses its first field.
 *
 * Targets: "name", "headline", "summary" (personal details fields), "skill:<id>"
 * (one skill), "entry:<index>" (an entry or skill group, by its position in the
 * full list) and "section" (the open section form, for a heading).
 */

export const SECTION_TARGET = "section";

export function entryTarget(index: number): string {
    return `entry:${index}`;
}

export function skillTarget(id: string): string {
    return `skill:${id}`;
}

/** The explicit target if the preview gave one, else the entry, else the section. */
export function resolveEditTarget(target: string | null | undefined, entryIndex: number | null): string {
    if (target) return target;
    return entryIndex != null ? entryTarget(entryIndex) : SECTION_TARGET;
}

const HIGHLIGHT_ATTR = "data-edit-highlight";
const HIGHLIGHT_MS = 1600;
const MAX_FRAMES = 20;
const FIELD_SELECTOR = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), [contenteditable="true"]';

function findTarget(root: ParentNode, target: string): HTMLElement | null {
    // Compared as text, so an id never needs selector escaping.
    return Array.from(root.querySelectorAll<HTMLElement>("[data-edit-target]"))
        .find((element) => element.getAttribute("data-edit-target") === target) ?? null;
}

/**
 * Scrolls the control for `target` into view, outlines it for a moment and, on a
 * pointer device, focuses its first field (a phone would pop up its keyboard).
 * The form may mount a few frames after navigation, so it looks again on each
 * frame for a short while. Returns a cancel function.
 */
export function revealEditTarget(root: ParentNode, target: string): () => void {
    let frame = 0;
    let handle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let element: HTMLElement | null = null;

    const reveal = () => {
        element = findTarget(root, target);
        if (!element) {
            if (++frame < MAX_FRAMES) handle = requestAnimationFrame(reveal);
            return;
        }
        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
        element.scrollIntoView?.({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
        if (target !== SECTION_TARGET && window.matchMedia?.("(pointer: fine)")?.matches) {
            const field = element.matches(FIELD_SELECTOR) ? element : element.querySelector<HTMLElement>(FIELD_SELECTOR);
            field?.focus({ preventScroll: true });
        }
        // Restart the outline even if a previous reveal of the same control is still showing.
        element.removeAttribute(HIGHLIGHT_ATTR);
        void element.offsetWidth;
        element.setAttribute(HIGHLIGHT_ATTR, "");
        const shown = element;
        timer = setTimeout(() => shown.removeAttribute(HIGHLIGHT_ATTR), HIGHLIGHT_MS);
    };

    handle = requestAnimationFrame(reveal);
    return () => {
        cancelAnimationFrame(handle);
        if (timer) clearTimeout(timer);
        element?.removeAttribute(HIGHLIGHT_ATTR);
    };
}

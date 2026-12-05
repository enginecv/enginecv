"use client";

import { ChevronLeft, ChevronRight, LayoutTemplate, Maximize2, X } from "lucide-react";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTemplateResume } from "@/components/templates/useTemplateResume";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useTranslation } from "@/lib/i18n";
import { localizedPath } from "@/lib/i18n/locales";
import {
    getNextTemplateIndex,
    getPreviousTemplateIndex,
    getTemplateCounterParams,
    limitShowcaseTemplates,
    normalizeTemplateIndex,
} from "@/lib/landing-template-carousel";
import { getBuiltinTemplates } from "@/lib/templates/enginecv-templates";
import { GALLERY_PATH, gallerySlugForTemplate } from "@/lib/templates/gallery";
import { templateDisplayMeta } from "@/lib/templates/template-display";
import type { TemplateDocument } from "@/lib/templates/template-schema";

/** How long each template stays on top of the stack before the next one is dealt. */
const AUTOPLAY_MS = 4500;
/** Sheets visible behind the top one. */
const STACK_DEPTH = 3;
/** Drag distance that counts as a swipe to the next or previous sheet. */
const SWIPE_PX = 40;
/** One curve for the stack, the tilt and the lift. */
const STACK_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const PAGE_RATIO = 794 / 1123;
const LIGHTBOX_MS = 380;
// Widths of the WebP variants written by scripts/generate-template-previews.ts.
const WEBP_WIDTHS = [480, 960] as const;

function prefersReducedMotion() {
    return typeof window !== "undefined"
        && typeof window.matchMedia === "function"
        && window.matchMedia("(prefers-reduced-motion: reduce)")?.matches === true;
}

function PreviewPicture({
    template,
    name,
    sizes,
    eager,
    priority,
    full,
    className,
}: {
    template: TemplateDocument;
    name: string;
    sizes: string;
    eager?: boolean;
    /** Fetch before the others (the first slide). */
    priority?: boolean;
    /** Use the full-size PNG only, for the enlarged view. */
    full?: boolean;
    className?: string;
}) {
    return (
        <picture className="block h-full w-full">
            {!full && (
                <source
                    type="image/webp"
                    srcSet={WEBP_WIDTHS.map((width) => `/template-previews/${template.id}-${width}.webp ${width}w`).join(", ")}
                    sizes={sizes}
                />
            )}
            <img
                src={`/template-previews/${template.id}.png`}
                alt={name}
                width={794}
                height={1123}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : eager ? "low" : "auto"}
                decoding="async"
                draggable={false}
                className={className ?? "h-full w-full object-cover object-top"}
            />
        </picture>
    );
}

/**
 * Where a sheet sits in the stack, by its place relative to the top sheet:
 * 0 is on top, 1..STACK_DEPTH recede up and to the right, the one just dealt
 * (-1) has flown off towards the viewer, and the rest wait unseen at the back.
 */
function sheetPose(rel: number): { transform: string; opacity: number; shade: number } {
    if (rel < 0) return { transform: "translate3d(-78%, 10%, 180px) rotateZ(-9deg)", opacity: 0, shade: 0 };
    if (rel === 0) return { transform: "translate3d(0, 0, var(--stack-lift, 0px))", opacity: 1, shade: 0 };
    const k = Math.min(rel, STACK_DEPTH + 1);
    return {
        transform: `translate3d(${k * 9}%, ${-k * 4.5}%, ${-k * 110}px) rotateZ(${k * 1.25}deg)`,
        opacity: rel > STACK_DEPTH ? 0 : 1,
        shade: Math.min(k * 0.2, 0.8),
    };
}

/**
 * One printed sheet in the hero stack. Memoised so dealing a sheet re-renders
 * only the sheets whose place changed. Only the top sheet is focusable; the
 * others are reached with the stack's own previous and next controls.
 */
const StackSheet = memo(function StackSheet({
    template,
    index,
    rel,
    onGoTo,
    onEnlarge,
    onLook,
}: {
    template: TemplateDocument;
    index: number;
    rel: number;
    onGoTo: (index: number) => void;
    onEnlarge: (rect: DOMRect) => void;
    onLook: (looking: boolean) => void;
}) {
    const { t } = useTranslation();
    const slideName = templateDisplayMeta(template, t).name;
    const active = rel === 0;
    const pose = sheetPose(rel);
    const timing: CSSProperties = {
        transitionDuration: "800ms",
        transitionTimingFunction: STACK_EASE,
        transitionDelay: `${Math.max(rel, 0) * 45}ms`,
    };
    return (
        <button
            type="button"
            aria-label={active ? `${t("templates.showcase.enlarge")}: ${slideName}` : slideName}
            aria-hidden={active ? undefined : true}
            tabIndex={active ? 0 : -1}
            data-testid={active ? "landing-template-preview" : undefined}
            data-template-id={active ? template.id : undefined}
            data-template-theme={active ? template.settings.theme : undefined}
            data-template-accent={active ? template.settings.colors.accent : undefined}
            onClick={(event) => {
                if (active) onEnlarge(event.currentTarget.getBoundingClientRect());
                else onGoTo(index);
            }}
            onPointerEnter={active ? () => onLook(true) : undefined}
            onPointerLeave={active ? () => onLook(false) : undefined}
            onFocus={active ? () => onLook(true) : undefined}
            onBlur={active ? () => onLook(false) : undefined}
            className={`group absolute left-[9%] top-[15%] block w-[58%] overflow-hidden rounded-[3px] bg-white shadow-[0_28px_48px_-18px_rgba(0,0,0,0.55),0_2px_6px_rgba(0,0,0,0.18)] [backface-visibility:hidden] will-change-transform transition-[transform,opacity] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface-1 ${
                active ? "cursor-zoom-in" : "cursor-pointer"
            } ${rel > STACK_DEPTH || rel < 0 ? "pointer-events-none" : ""}`}
            style={{
                aspectRatio: "794 / 1123",
                transform: pose.transform,
                opacity: pose.opacity,
                zIndex: rel < 0 ? 50 : 40 - rel,
                ...timing,
            }}
        >
            <PreviewPicture
                template={template}
                name={slideName}
                sizes="(min-width: 1280px) 420px, (min-width: 640px) 50vw, 60vw"
                eager={rel <= STACK_DEPTH}
                priority={index === 0}
            />
            {/* Sheets further back sit in the stack's shadow. */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-black transition-opacity motion-reduce:transition-none"
                style={{ opacity: pose.shade, ...timing }}
            />
            {active && (
                <span
                    aria-hidden="true"
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                    <Maximize2 className="h-4 w-4" />
                </span>
            )}
        </button>
    );
});

/**
 * The hero's 3D stage: the sheets lie in a tilted stack, and the whole stack
 * leans a few degrees towards the pointer. Looking at the top sheet (hover or
 * focus) straightens the stack and lifts that sheet towards the viewer.
 * Swiping sideways deals the next or previous sheet.
 */
function TemplateStack({
    templates,
    selectedIndex,
    looking,
    reducedMotion,
    onGoTo,
    onPrevious,
    onNext,
    onEnlarge,
    onLook,
}: {
    templates: TemplateDocument[];
    selectedIndex: number;
    looking: boolean;
    reducedMotion: boolean;
    onGoTo: (index: number) => void;
    onPrevious: () => void;
    onNext: () => void;
    onEnlarge: (rect: DOMRect) => void;
    onLook: (looking: boolean) => void;
}) {
    const { t } = useTranslation();
    const stageRef = useRef<HTMLDivElement>(null);
    const swipeRef = useRef<{ x: number; y: number } | null>(null);
    const suppressClickRef = useRef(false);
    const total = templates.length;

    // The stack leans towards the mouse wherever it is in the window, measured from the
    // stack's own centre and scaled by the viewport, so the lean is the same on any screen.
    useEffect(() => {
        if (reducedMotion) return;
        let frame = 0;
        let pointer: { x: number; y: number } | null = null;
        const apply = () => {
            frame = 0;
            const stage = stageRef.current;
            if (!stage) return;
            let x = 0;
            let y = 0;
            if (pointer) {
                const box = stage.getBoundingClientRect();
                const clamp = (value: number) => Math.max(-1, Math.min(1, value));
                x = clamp((pointer.x - (box.left + box.width / 2)) / window.innerWidth);
                y = clamp((pointer.y - (box.top + box.height / 2)) / window.innerHeight);
            }
            stage.style.setProperty("--tilt-x", `${x * 16}deg`);
            stage.style.setProperty("--tilt-y", `${-y * 12}deg`);
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(apply);
        };
        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            pointer = { x: event.clientX, y: event.clientY };
            schedule();
        };
        const onLeave = () => {
            pointer = null;
            schedule();
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        return () => {
            window.removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [reducedMotion]);

    const tilt = looking
        ? "rotateX(3deg) rotateY(-5deg) rotateZ(0deg)"
        : "rotateX(calc(16deg + var(--tilt-y, 0deg))) rotateY(calc(-24deg + var(--tilt-x, 0deg))) rotateZ(3deg)";

    return (
        <div
            role="group"
            aria-roledescription="carousel"
            aria-label={t("nav.templates")}
            className="relative mx-auto aspect-square w-full max-w-[720px] touch-pan-y select-none [perspective:2000px]"
            onPointerDown={(event) => {
                swipeRef.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={(event) => {
                const start = swipeRef.current;
                swipeRef.current = null;
                if (!start) return;
                const dx = event.clientX - start.x;
                if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
                suppressClickRef.current = true;
                if (dx < 0) onNext();
                else onPrevious();
            }}
            onClickCapture={(event) => {
                // A swipe ends over a sheet; it must not also open or pick that sheet.
                if (!suppressClickRef.current) return;
                suppressClickRef.current = false;
                event.stopPropagation();
            }}
        >
            <div
                ref={stageRef}
                className="absolute inset-0 [transform-style:preserve-3d] transition-transform motion-reduce:transition-none"
                style={{
                    transform: tilt,
                    transitionDuration: "700ms",
                    transitionTimingFunction: STACK_EASE,
                    ["--stack-lift" as string]: looking ? "90px" : "0px",
                }}
            >
                {templates.map((template, index) => {
                    let rel = normalizeTemplateIndex(index - selectedIndex, total);
                    if (total > 2 && rel === total - 1) rel = -1;
                    return (
                        <StackSheet
                            key={template.id}
                            template={template}
                            index={index}
                            rel={rel}
                            onGoTo={onGoTo}
                            onEnlarge={onEnlarge}
                            onLook={onLook}
                        />
                    );
                })}
            </div>
        </div>
    );
}

/**
 * Full-size view of one template. It grows out of the card that was clicked,
 * fades the page behind it, and can step through the other templates with the
 * arrow keys or buttons.
 */
function TemplateLightbox({
    open,
    template,
    name,
    originRect,
    onClose,
    onPrevious,
    onNext,
}: {
    open: boolean;
    template: TemplateDocument;
    name: string;
    originRect: DOMRect | null;
    onClose: () => void;
    onPrevious: () => void;
    onNext: () => void;
}) {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
    const [shown, setShown] = useState(false);
    const dialogRef = useDialogFocus<HTMLDivElement>(open, onClose);

    // Where the page starts: the clicked card's position and size, so it grows out of it.
    const fromTransform = useMemo(() => {
        if (!open || !originRect || typeof window === "undefined") return "scale(0.92)";
        const finalHeight = Math.min(window.innerHeight * 0.9, (window.innerWidth * 0.94) / PAGE_RATIO);
        const finalWidth = finalHeight * PAGE_RATIO;
        const dx = originRect.left + originRect.width / 2 - window.innerWidth / 2;
        const dy = originRect.top + originRect.height / 2 - window.innerHeight / 2;
        return `translate(${dx}px, ${dy}px) scale(${originRect.width / finalWidth})`;
    }, [open, originRect]);

    // State changes happen in frame and timer callbacks: the first frame paints the
    // start position, the second releases it; on close the page stays rendered
    // until its exit transition has finished.
    useEffect(() => {
        if (open) {
            const frame = requestAnimationFrame(() => requestAnimationFrame(() => {
                setMounted(true);
                setShown(true);
            }));
            return () => cancelAnimationFrame(frame);
        }
        const frame = requestAnimationFrame(() => setShown(false));
        const timer = window.setTimeout(() => setMounted(false), LIGHTBOX_MS);
        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "ArrowLeft") onPrevious();
            if (event.key === "ArrowRight") onNext();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKey);
        };
    }, [open, onNext, onPrevious]);

    // Rendered while open too, so the dialog's focus and Escape handling find the element.
    if (!open && !mounted) return null;

    const easing = "cubic-bezier(0.22, 0.8, 0.2, 1)";
    return (
        <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={name}
            data-testid="landing-template-lightbox"
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
            onClick={onClose}
        >
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity motion-reduce:transition-none"
                style={{ opacity: shown ? 1 : 0, transitionDuration: `${LIGHTBOX_MS}ms` }}
            />
            <div
                className="relative overflow-hidden rounded-md bg-white shadow-2xl transition-[transform,opacity] motion-reduce:transition-none"
                style={{
                    height: "min(90vh, calc(94vw / 0.7069))",
                    aspectRatio: "794 / 1123",
                    transform: shown ? "translate(0, 0) scale(1)" : fromTransform,
                    opacity: shown ? 1 : 0.4,
                    transitionDuration: `${LIGHTBOX_MS}ms`,
                    transitionTimingFunction: easing,
                }}
                onClick={(event) => event.stopPropagation()}
            >
                <PreviewPicture
                    key={template.id}
                    template={template}
                    name={name}
                    sizes="(min-width: 1024px) 640px, 94vw"
                    eager
                    full
                />
            </div>

            <div
                className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4 transition-opacity motion-reduce:transition-none"
                style={{ opacity: shown ? 1 : 0, transitionDuration: `${LIGHTBOX_MS}ms` }}
                onClick={(event) => event.stopPropagation()}
            >
                <p className="truncate text-sm font-medium text-white/90">{name}</p>
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t("common.close")}
                    onClick={onClose}
                    className="h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                    <X className="h-5 w-5" aria-hidden="true" />
                </Button>
            </div>
            {([
                { side: "left", label: t("templates.showcase.previous"), onClick: onPrevious, Icon: ChevronLeft },
                { side: "right", label: t("templates.showcase.next"), onClick: onNext, Icon: ChevronRight },
            ] as const).map(({ side, label, onClick, Icon }) => (
                <Button
                    key={side}
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={label}
                    onClick={(event) => {
                        event.stopPropagation();
                        onClick();
                    }}
                    className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 rounded-full bg-white/10 text-white transition-opacity hover:bg-white/20 hover:text-white motion-reduce:transition-none sm:inline-flex ${side === "left" ? "left-4" : "right-4"}`}
                    style={{ opacity: shown ? 1 : 0, transitionDuration: `${LIGHTBOX_MS}ms` }}
                >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                </Button>
            ))}
        </div>
    );
}

/**
 * Hero template showcase: the real template previews as a stack of printed
 * sheets in 3D. The top sheet is dealt off every few seconds; the stack pauses
 * while it is hovered, focused or enlarged, and stays still for visitors who
 * ask for reduced motion. Looking at the top sheet lifts it, clicking it
 * enlarges it, and the button under it starts a resume from it.
 */
export function LandingWorkbenchDemo() {
    const { t, locale } = useTranslation();
    const templates = useMemo(() => limitShowcaseTemplates(getBuiltinTemplates()), []);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [looking, setLooking] = useState(false);
    const [enlarged, setEnlarged] = useState(false);
    const [originRect, setOriginRect] = useState<DOMRect | null>(null);
    const originIndexRef = useRef(0);
    const templateAction = useTemplateResume();
    const total = templates.length;
    const selectedTemplate = templates[selectedIndex];
    const counterParams = getTemplateCounterParams(selectedIndex, total);
    const reducedMotion = useMemo(() => prefersReducedMotion(), []);

    // One timer per resting position, so any manual move restarts the countdown.
    useEffect(() => {
        if (hovered || enlarged || reducedMotion || total < 2) return;
        const timer = window.setTimeout(() => {
            if (!document.hidden) setSelectedIndex((index) => getNextTemplateIndex(index, total));
        }, AUTOPLAY_MS);
        return () => window.clearTimeout(timer);
    }, [hovered, enlarged, reducedMotion, selectedIndex, total]);

    const goTo = useCallback((index: number) => {
        setSelectedIndex(normalizeTemplateIndex(index, total));
    }, [total]);
    const goPrevious = useCallback(() => setSelectedIndex((index) => getPreviousTemplateIndex(index, total)), [total]);
    const goNext = useCallback(() => setSelectedIndex((index) => getNextTemplateIndex(index, total)), [total]);

    const selectedRef = useRef(selectedIndex);
    selectedRef.current = selectedIndex;
    const openLightbox = useCallback((rect: DOMRect) => {
        originIndexRef.current = selectedRef.current;
        setOriginRect(rect);
        setEnlarged(true);
    }, []);

    if (!selectedTemplate) {
        return (
            <aside
                data-testid="landing-template-showcase"
                className="flex min-h-96 items-center justify-center border border-dashed border-edge bg-surface-1 p-8 text-center"
            >
                <div>
                    <LayoutTemplate className="mx-auto h-8 w-8 text-accent" aria-hidden="true" />
                    <h2 className="mt-4 text-lg font-semibold text-strong">
                        {t("templates.showcase.emptyTitle")}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-mid">
                        {t("templates.showcase.emptyDescription")}
                    </p>
                </div>
            </aside>
        );
    }

    const name = templateDisplayMeta(selectedTemplate, t).name;
    const slug = gallerySlugForTemplate(selectedTemplate.id);

    return (
        <aside
            data-testid="landing-template-showcase"
            data-selected="true"
            aria-hidden="false"
            className="min-w-0"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
        >
            <TemplateStack
                templates={templates}
                selectedIndex={selectedIndex}
                looking={looking && !enlarged}
                reducedMotion={reducedMotion}
                onGoTo={goTo}
                onPrevious={goPrevious}
                onNext={goNext}
                onEnlarge={openLightbox}
                onLook={setLooking}
            />

            <div className="mt-2 flex flex-col gap-4 border-t border-edge pt-4 sm:flex-row sm:items-center sm:gap-6">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex shrink-0 items-center">
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            data-testid="landing-template-previous"
                            aria-label={t("templates.showcase.previous")}
                            onClick={goPrevious}
                            className="h-9 w-9"
                        >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            data-testid="landing-template-next"
                            aria-label={t("templates.showcase.next")}
                            onClick={goNext}
                            className="h-9 w-9"
                        >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-baseline gap-3">
                            <h2 className="truncate text-base font-medium text-strong">{name}</h2>
                            <span
                                data-testid="landing-template-counter"
                                aria-live="polite"
                                className="shrink-0 font-[family-name:var(--font-geist-mono)] text-xs tabular-nums text-dim"
                            >
                                {t("templates.showcase.counter", counterParams)}
                            </span>
                        </div>
                        {slug ? (
                            <p className="line-clamp-2 text-sm leading-5 text-mid">
                                {t(`gallery.summary.${slug}`)}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <Link
                        href={localizedPath(GALLERY_PATH, locale)}
                        className="text-sm text-mid underline-offset-4 hover:text-strong hover:underline"
                    >
                        {t("gallery.backToAll")}
                    </Link>
                    <Button
                        type="button"
                        data-testid="landing-template-use-button"
                        disabled={templateAction.pendingTemplateId !== null}
                        onClick={() => void templateAction.useTemplate(selectedTemplate.id)}
                        aria-label={t("templates.use.named", { name })}
                    >
                        {templateAction.pendingTemplateId === selectedTemplate.id
                            ? t("templates.use.creating")
                            : t("landing.workbench.useTemplate")}
                    </Button>
                </div>
            </div>

            {templateAction.error && (
                <div
                    role="alert"
                    data-testid="landing-template-use-error"
                    className="mt-4 flex items-start justify-between gap-3 rounded-md border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-danger-soft"
                >
                    <span>{templateAction.error}</span>
                    <button
                        type="button"
                        onClick={templateAction.clearError}
                        className="shrink-0 text-xs font-semibold underline underline-offset-2"
                    >
                        {t("templates.use.dismissError")}
                    </button>
                </div>
            )}

            <TemplateLightbox
                open={enlarged}
                template={selectedTemplate}
                name={name}
                originRect={originIndexRef.current === selectedIndex ? originRect : null}
                onClose={() => setEnlarged(false)}
                onPrevious={goPrevious}
                onNext={goNext}
            />
        </aside>
    );
}

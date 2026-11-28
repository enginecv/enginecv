import { db } from "@/lib/db";
import { createId } from "@/lib/id";
import { loadCv } from "@/lib/letters/store";
import type { Resume } from "@/lib/schema";
import { detailsFromCv, linksFromCv } from "./resolve";
import { DETAIL_KEYS, emailSignatureSchema, signatureLinkSchema, type DetailOverrides, type EmailSignature } from "./schema";

export class SignatureOperationError extends Error {
    constructor(readonly code: "not-found" | "cv-missing") {
        super(code);
    }
}

export async function getSignature(id: string): Promise<EmailSignature | null> {
    const parsed = emailSignatureSchema.safeParse(await db.emailSignatures.get(id));
    return parsed.success ? parsed.data : null;
}

/** Every readable signature, most recently edited first. */
export async function listSignatures(): Promise<EmailSignature[]> {
    const rows = await db.emailSignatures.orderBy("updatedAt").reverse().toArray();
    return rows.flatMap((row) => {
        const parsed = emailSignatureSchema.safeParse(row);
        return parsed.success ? [parsed.data] : [];
    });
}

export async function listSignaturesForCv(cvId: string): Promise<EmailSignature[]> {
    return (await db.emailSignatures.where("cvId").equals(cvId).toArray()).map((row) => emailSignatureSchema.parse(row));
}

/** WCAG contrast of a hex colour against white. */
function contrastWithWhite(hex: string): number {
    const value = Number.parseInt(hex.slice(1), 16);
    const linear = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    return 1.05 / (luminance + 0.05);
}

/** The CV's accent when links in it stay readable on a white message; otherwise the default. */
function accentFromCv(cv: Resume): string | undefined {
    const accent = cv.settings.colors.accent;
    return /^#[0-9a-f]{6}$/i.test(accent) && contrastWithWhite(accent) >= 3 ? accent : undefined;
}

/** A new signature: linked to `cvId`, or standalone without one. */
export async function createSignature(options: { cvId?: string | null; title?: string; now?: number } = {}): Promise<EmailSignature> {
    const now = options.now ?? Date.now();
    const cv = options.cvId ? await loadCv(options.cvId) : null;
    if (options.cvId && !cv) throw new SignatureOperationError("cv-missing");
    const accent = cv ? accentFromCv(cv) : undefined;
    const signature = emailSignatureSchema.parse({
        id: createId(),
        title: options.title ?? "",
        cvId: cv ? options.cvId : null,
        standalone: !cv,
        ...(accent ? { design: { accentColor: accent } } : {}),
        createdAt: now,
        updatedAt: now,
    });
    await db.emailSignatures.put(signature);
    return signature;
}

export type SaveSignatureResult = { ok: true; signature: EmailSignature } | { ok: false; conflict: EmailSignature | null };

/** Saves unless another tab saved a newer copy since this one was loaded. */
export async function saveSignature(signature: EmailSignature, loadedUpdatedAt: number, now: number = Date.now()): Promise<SaveSignatureResult> {
    return db.transaction("rw", db.emailSignatures, async () => {
        const stored = await db.emailSignatures.get(signature.id);
        if (stored && stored.updatedAt > loadedUpdatedAt) {
            const newer = emailSignatureSchema.safeParse(stored);
            return { ok: false as const, conflict: newer.success ? newer.data : null };
        }
        // Strictly later than what was loaded, so the next conflict check can tell.
        const next = emailSignatureSchema.parse({ ...signature, updatedAt: Math.max(now, loadedUpdatedAt + 1) });
        await db.emailSignatures.put(next);
        return { ok: true as const, signature: next };
    });
}

/** Deletes and returns the row, so the caller can offer undo. */
export async function deleteSignature(id: string): Promise<EmailSignature | null> {
    const row = await getSignature(id);
    if (row) await db.emailSignatures.delete(id);
    return row;
}

export async function restoreSignature(row: EmailSignature): Promise<void> {
    await db.emailSignatures.put(row);
}

export async function duplicateSignature(id: string, title: string, now: number = Date.now()): Promise<EmailSignature> {
    const source = await getSignature(id);
    if (!source) throw new SignatureOperationError("not-found");
    const copy = emailSignatureSchema.parse({
        ...source,
        id: createId(),
        title,
        links: source.links?.map((entry) => ({ ...entry, id: createId() })) ?? null,
        createdAt: now,
        updatedAt: now,
    });
    await db.emailSignatures.put(copy);
    return copy;
}

/**
 * The signature holding what it shows right now, with no CV behind it: each visible detail the CV
 * supplied becomes the signature's own value, and the CV's links become its list.
 */
export function standaloneCopy(signature: EmailSignature, cv: Pick<Resume, "basics"> | null, now: number): EmailSignature {
    const fromCv = cv && !signature.standalone ? detailsFromCv(cv) : null;
    const overrides: DetailOverrides = { ...signature.detailOverrides };
    if (fromCv) {
        for (const key of DETAIL_KEYS) {
            if (overrides[key] === undefined && fromCv[key]) overrides[key] = fromCv[key];
        }
    }
    const links = signature.links ?? (cv && !signature.standalone ? linksFromCv(cv).map((entry) => signatureLinkSchema.parse(entry)) : []);
    return emailSignatureSchema.parse({ ...signature, cvId: null, standalone: true, detailOverrides: overrides, links, updatedAt: now });
}

/** Stops following the CV; the signature keeps exactly what it showed. */
export async function makeSignatureStandalone(id: string, now: number = Date.now()): Promise<EmailSignature> {
    return db.transaction("rw", db.emailSignatures, db.resumes, async () => {
        const signature = await getSignature(id);
        if (!signature) throw new SignatureOperationError("not-found");
        const next = standaloneCopy(signature, await loadCv(signature.cvId), now);
        await db.emailSignatures.put(next);
        return next;
    });
}

/** Follows a CV from now on. Values the person typed stay as overrides; empty ones are dropped so the CV fills them. */
export async function linkSignatureToCv(id: string, cvId: string, now: number = Date.now()): Promise<EmailSignature> {
    return db.transaction("rw", db.emailSignatures, db.resumes, async () => {
        const signature = await getSignature(id);
        if (!signature) throw new SignatureOperationError("not-found");
        if (!(await loadCv(cvId))) throw new SignatureOperationError("cv-missing");
        const overrides = Object.fromEntries(Object.entries(signature.detailOverrides).filter(([, value]) => value !== undefined && value.trim() !== ""));
        const next = emailSignatureSchema.parse({
            ...signature,
            cvId,
            standalone: false,
            detailOverrides: overrides,
            // An empty own list would hide the CV's links; follow the CV's instead.
            links: signature.links && signature.links.length > 0 ? signature.links : null,
            updatedAt: now,
        });
        await db.emailSignatures.put(next);
        return next;
    });
}

/**
 * Part of deleting a CV: its signatures become standalone copies of what they showed, so nothing
 * changes in them. Runs inside the caller's transaction, which must include both tables.
 */
export async function detachSignaturesFromCv(cv: Pick<Resume, "basics"> & { id?: string }, now: number = Date.now()): Promise<void> {
    if (!cv.id) return;
    const signatures = await listSignaturesForCv(cv.id);
    if (signatures.length === 0) return;
    await db.emailSignatures.bulkPut(signatures.map((signature) => standaloneCopy(signature, cv, now)));
}

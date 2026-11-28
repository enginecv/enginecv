import type { Table } from "dexie";
import { db } from "@/lib/db";
import { listLettersForCv } from "@/lib/letters/store";
import { restoreRetiredDocument } from "@/lib/workspace/controller";
import type { WorkspaceDocRecord } from "@/lib/workspace/types";

type Row<T> = T extends Table<infer R, never, never> ? R : T extends Table<infer R> ? R : never;
type ResumeRow = Row<typeof db.resumes>;
type LetterRow = Row<typeof db.coverLetters>;
type TemplateRow = Row<typeof db.templates>;
type SignatureRow = Row<typeof db.emailSignatures>;

/** Everything a CV delete removes or rewrites, kept for a few seconds so the delete can be undone. */
export interface DeletedCvSnapshot {
    resume: ResumeRow;
    letters: LetterRow[];
    /** Signatures linked to the CV, as they were before the delete made them standalone. */
    signatures: SignatureRow[];
    /** The workspace row, only when the file was kept (a deleted file is not brought back). */
    workspaceRow: WorkspaceDocRecord | undefined;
}

/** Read before deleting; returns null when the CV is already gone. */
export async function snapshotCvForUndo(cvId: string): Promise<DeletedCvSnapshot | null> {
    const resume = await db.resumes.get(cvId);
    if (!resume) return null;
    return {
        resume,
        letters: await listLettersForCv(cvId),
        signatures: await db.emailSignatures.where("cvId").equals(cvId).toArray(),
        workspaceRow: await db.workspaceDocs.get(cvId),
    };
}

/** Puts the CV, its letters (as they were before any choice) and its signatures (linked again) back. */
export async function restoreDeletedCv(snapshot: DeletedCvSnapshot, fileKept: boolean): Promise<void> {
    await db.transaction("rw", db.resumes, db.coverLetters, db.emailSignatures, async () => {
        await db.resumes.put(snapshot.resume);
        if (snapshot.letters.length > 0) await db.coverLetters.bulkPut(snapshot.letters);
        // Older snapshots (taken before signatures existed) have none.
        if (snapshot.signatures?.length) await db.emailSignatures.bulkPut(snapshot.signatures);
    });
    if (fileKept && snapshot.workspaceRow) await restoreRetiredDocument(snapshot.workspaceRow).catch(() => undefined);
}

export async function snapshotTemplateForUndo(templateId: string): Promise<TemplateRow | null> {
    return (await db.templates.get(templateId)) ?? null;
}

export async function restoreDeletedTemplate(row: TemplateRow): Promise<void> {
    await db.templates.put(row);
}

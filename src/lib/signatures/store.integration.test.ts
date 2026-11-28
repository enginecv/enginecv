import { beforeEach, describe, expect, it } from "vitest";
import { restoreDeletedCv, snapshotCvForUndo } from "@/lib/cv-undo";
import { db } from "@/lib/db";
import { deleteCvWithLetters } from "@/lib/letters/store";
import { makeCv, resetLetterTables } from "../../../test/setup/letter-fixtures";
import { resolveSignature } from "./resolve";
import {
    createSignature,
    duplicateSignature,
    getSignature,
    linkSignatureToCv,
    makeSignatureStandalone,
    saveSignature,
    SignatureOperationError,
} from "./store";

beforeEach(async () => {
    await resetLetterTables();
    await db.emailSignatures.clear();
});

describe("email signature store", () => {
    it("creates one linked to a CV, taking its accent only when links would stay readable", async () => {
        await db.resumes.put(makeCv({ accent: "#0b6e4f" }));
        const linked = await createSignature({ cvId: "cv-1", now: 10 });
        expect(linked).toMatchObject({ cvId: "cv-1", standalone: false, design: { accentColor: "#0b6e4f" } });

        await db.resumes.put(makeCv({ id: "cv-2", accent: "#ffaa8d" }));
        expect((await createSignature({ cvId: "cv-2" })).design.accentColor).toBe("#2563eb");
    });

    it("creates a standalone one, and refuses a CV that does not exist", async () => {
        expect(await createSignature({})).toMatchObject({ cvId: null, standalone: true });
        await expect(createSignature({ cvId: "nope" })).rejects.toBeInstanceOf(SignatureOperationError);
    });

    it("does not overwrite a copy another tab saved first", async () => {
        const signature = await createSignature({ now: 10 });
        const first = await saveSignature({ ...signature, title: "Work" }, 10, 20);
        expect(first.ok).toBe(true);
        const stale = await saveSignature({ ...signature, title: "Stale" }, 10, 30);
        expect(stale).toMatchObject({ ok: false, conflict: { title: "Work" } });
        expect((await getSignature(signature.id))?.title).toBe("Work");
    });

    it("keeps what it shows when it stops following the CV, and follows a CV again without losing typed values", async () => {
        const cv = makeCv();
        cv.basics.linkedin = "linkedin.com/in/amina";
        await db.resumes.put(cv);
        const signature = await createSignature({ cvId: "cv-1" });
        await saveSignature({ ...signature, detailOverrides: { company: "Acme" }, hiddenDetails: ["phone"] }, signature.updatedAt);
        const before = resolveSignature((await getSignature(signature.id))!, cv);

        const standalone = await makeSignatureStandalone(signature.id);
        expect(standalone).toMatchObject({ cvId: null, standalone: true });
        expect(resolveSignature(standalone, null).details).toEqual(before.details);
        expect(resolveSignature(standalone, null).links).toEqual(before.links);

        const relinked = await linkSignatureToCv(signature.id, "cv-1");
        expect(relinked.detailOverrides.company).toBe("Acme");
        expect(relinked.hiddenDetails).toEqual(["phone"]);
    });

    it("duplicates with a new name and id", async () => {
        const signature = await createSignature({ title: "Work" });
        const copy = await duplicateSignature(signature.id, "Work (copy)");
        expect(copy.id).not.toBe(signature.id);
        expect(copy.title).toBe("Work (copy)");
    });
});

describe("deleting a CV", () => {
    it("turns its signatures into standalone copies that look the same, and undo links them again", async () => {
        await db.resumes.put(makeCv());
        const signature = await createSignature({ cvId: "cv-1" });
        const shown = resolveSignature(signature, makeCv()).details;

        const snapshot = await snapshotCvForUndo("cv-1");
        await deleteCvWithLetters("cv-1", []);
        const detached = (await getSignature(signature.id))!;
        expect(detached).toMatchObject({ cvId: null, standalone: true });
        expect(resolveSignature(detached, null).details).toEqual(shown);

        await restoreDeletedCv(snapshot!, false);
        expect(await getSignature(signature.id)).toMatchObject({ cvId: "cv-1", standalone: false, detailOverrides: {} });
    });
});

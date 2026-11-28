import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";

const VERSION_8 = {
    resumes: "id, updatedAt",
    resumeHistory: "++id, resumeId, createdAt, trigger",
    templates: "id, updatedAt, createdAt",
    coverLetters: "id, cvId, updatedAt, status",
    letterParagraphs: "id, updatedAt",
    workspace: "id",
    workspaceDocs: "docId, kind, state",
    workspaceActivity: "++id, at, docId",
    letterHistory: "++id, letterId, createdAt",
    jobApplications: "id, stage, updatedAt, archivedAt, trashedAt",
    jobSubmissionPackets: "id, applicationId, submissionId, capturedAt",
    jobApplicationHistory: "++id, applicationId, createdAt",
};

describe("database version 9", () => {
    it("adds email signatures to a version 8 database and keeps every row", async () => {
        db.close();
        await Dexie.delete(db.name);
        const old = new Dexie(db.name);
        old.version(8).stores(VERSION_8);
        await old.open();
        const cv = { id: "cv-1", updatedAt: 5 };
        const job = { id: "job-1", stage: "applied", updatedAt: 6, archivedAt: null, trashedAt: null };
        await old.table("resumes").add(cv);
        await old.table("jobApplications").add(job);
        old.close();

        await db.open();
        expect(db.verno).toBe(9);
        expect(await db.resumes.toArray()).toEqual([cv]);
        expect(await db.jobApplications.toArray()).toEqual([job]);
        expect(await db.emailSignatures.count()).toBe(0);
        expect(db.emailSignatures.schema.indexes.map((index) => index.name).sort()).toEqual(["cvId", "updatedAt"]);
    });
});

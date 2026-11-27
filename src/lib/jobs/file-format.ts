import { z } from "zod";
import { MAX_AUTHORING_TEXT_BYTES, repairJsonText } from "@/lib/agent/authoring/parse-text";
import { checkFormat, parseFormat } from "@/lib/workspace/format-version";
import type { DocReason } from "@/lib/workspace/types";
import { defaultContext, newApplication, type OperationContext } from "./operations";
import { portableJobApplicationSchema, type JobApplication } from "./schema";

/**
 * The workspace file of one tracked job: `format`, then the whole application with ISO timestamps. A file
 * the app already tracks is a whole record: every list must be present (an omitted list is an error, never
 * "empty it"). A file that is new to the app may give only some fields; the rest get the values of a job
 * created in the app. The local revision counter is bookkeeping of this browser and never written.
 * Recorded copies are referenced by id and hash only; their contents never appear here.
 */

export const APPLICATION_FORMAT = "enginecv.application/v1";

const fileSchema = portableJobApplicationSchema;

/** The canonical text the app writes: stable key order (the schema's), two-space indent, newline at the end. */
export function applicationFileText(application: JobApplication): string {
    const portable: Record<string, unknown> = { format: APPLICATION_FORMAT, ...z.encode(fileSchema, application) };
    delete portable.revision;
    return `${JSON.stringify(portable, null, 2)}\n`;
}

export type ApplicationParseResult =
    | { ok: true; application: Omit<JobApplication, "revision">; id: string | null }
    | { ok: false; reason: DocReason };

type ReadResult = { ok: true; document: Record<string, unknown> } | { ok: false; reason: DocReason };

/** The JSON object of a job file with a supported `format`. */
function readDocument(text: string): ReadResult {
    const repaired = repairJsonText(text, { maxBytes: MAX_AUTHORING_TEXT_BYTES });
    if (repaired.status === "blocked") return { ok: false, reason: { code: repaired.error.code, line: repaired.error.line, column: repaired.error.column } };
    const value = repaired.value;
    if (typeof value !== "object" || value === null || Array.isArray(value)) return { ok: false, reason: { code: "no-document" } };
    const document = value as Record<string, unknown>;
    // Unlike CVs and letters, the format is required: it is what marks a JSON file as a job.
    if (document.format === undefined) return { ok: false, reason: { code: "no-document", detail: "format" } };
    const format = checkFormat(document.format, parseFormat(APPLICATION_FORMAT)!);
    if (!format.ok) return { ok: false, reason: format.reason };
    return { ok: true, document };
}

/** Validates a whole record. `id` in the result is the one the file names, or null when it names none. */
function decodeRecord(document: Record<string, unknown>, namedId: string | null): ApplicationParseResult {
    const rest: Record<string, unknown> = { ...document };
    delete rest.format;
    // Revision 1 stands in for the local counter so the shared schema can be used; the codec replaces it.
    const parsed = z.safeDecode(fileSchema, { ...rest, revision: 1 } as z.input<typeof fileSchema>);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return { ok: false, reason: { code: "invalid-field", detail: issue ? issue.path.join(".") || issue.message : undefined } };
    }
    const application: Omit<JobApplication, "revision"> & { revision?: number } = { ...parsed.data };
    delete application.revision;
    return { ok: true, application, id: namedId };
}

const namedIdOf = (document: Record<string, unknown>) => (typeof document.id === "string" ? document.id : null);

/** Validates the file of a job the app already tracks. Never throws; a bad file is `{ ok: false }` and changes nothing. */
export function parseApplicationText(text: string): ApplicationParseResult {
    const read = readDocument(text);
    return read.ok ? decodeRecord(read.document, namedIdOf(read.document)) : read;
}

/**
 * Validates the file of a job that is new to the app (an agent added it). It needs only `format`, `company`
 * and `role`; what it leaves out gets the values of a job created in the app, with a fresh id when the file
 * names none. The result is then checked as a whole record, so what the file does give follows the same
 * rules. A complete file reads the same as with `parseApplicationText`. Never used for a tracked job's file.
 */
export function parseNewApplicationText(text: string, ctx: OperationContext = defaultContext()): ApplicationParseResult {
    const read = readDocument(text);
    if (!read.ok) return read;
    const created = newApplication({ company: "-", role: "-" }, ctx);
    const defaults: Record<string, unknown> = z.encode(fileSchema, { ...created, events: created.events.map((item) => ({ ...item, source: "workspace" as const })) });
    // Company and role come from the file or not at all.
    delete defaults.company;
    delete defaults.role;
    return decodeRecord({ ...defaults, ...read.document }, namedIdOf(read.document));
}

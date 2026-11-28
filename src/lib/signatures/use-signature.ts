"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "@/lib/db";
import { useAutosavedRecord, type AutosavedRecordState } from "@/lib/documents/use-autosaved-record";
import { loadCv } from "@/lib/letters/store";
import type { Resume } from "@/lib/schema";
import { resolveSignature, type ResolvedSignature } from "./resolve";
import type { EmailSignature } from "./schema";
import { getSignature, saveSignature } from "./store";

export interface UseSignature extends Omit<AutosavedRecordState<EmailSignature>, "record"> {
    signature: EmailSignature | null;
    /** The linked CV right now; null when standalone or gone. */
    cv: Resume | null;
    resolved: ResolvedSignature | null;
}

/** One open signature: autosaved like a letter, with its linked CV followed live. */
export function useSignature(signatureId: string): UseSignature {
    const { record: signature, ...state } = useAutosavedRecord<EmailSignature>({
        id: signatureId,
        load: getSignature,
        save: async (current, loadedUpdatedAt) => {
            const result = await saveSignature(current, loadedUpdatedAt);
            return result.ok ? { ok: true, record: result.signature } : { ok: false, conflict: result.conflict };
        },
        watch: (id) => db.emailSignatures.get(id),
    });

    // Each result carries the id it was read for, so a stale read is never taken for "no CV".
    const cvId = signature?.cvId ?? null;
    const cvRead = useLiveQuery(async () => ({ id: cvId, cv: await loadCv(cvId) }), [cvId]);
    const cvLoading = cvId !== null && (cvRead === undefined || cvRead.id !== cvId);
    const cv = !cvLoading && cvRead ? cvRead.cv : null;

    const resolved = useMemo(() => (signature && !cvLoading ? resolveSignature(signature, cv) : null), [signature, cv, cvLoading]);
    return { ...state, signature, cv, resolved };
}

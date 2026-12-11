"use client";

import { useEffect } from "react";
import { purgeLegacyTracking } from "@/lib/legacy-tracking";

/** Clears tracking cookies and the stored consent choice left behind by earlier versions. */
export function LegacyTrackingPurge() {
    useEffect(() => {
        purgeLegacyTracking();
    }, []);

    return null;
}

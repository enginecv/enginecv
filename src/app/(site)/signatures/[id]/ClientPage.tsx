"use client";

import { use } from "react";
import { SignatureEditor } from "@/components/signatures/SignatureEditor";

export default function SignatureEditorPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return <SignatureEditor signatureId={id} />;
}

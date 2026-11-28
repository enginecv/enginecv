"use client";

import { Check, ClipboardCopy, Code2, Download, FileCode2, Type } from "lucide-react";
import { useMemo, useState } from "react";
import { ExportDialogFrame, ExportNotice, type ExportFormatCard } from "@/components/editor/export-dialog-parts";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { downloadBlob } from "@/lib/export";
import { ClipboardDeniedError, copyRichToClipboard, copyTextToClipboard } from "@/lib/export-clipboard";
import { useTranslation } from "@/lib/i18n";
import { renderSignatureText } from "@/lib/signatures/render";
import type { ResolvedSignature } from "@/lib/signatures/resolve";

export type SignatureExportFormat = "paste" | "html" | "text" | "file";
const FORMATS: { id: SignatureExportFormat; icon: ExportFormatCard["icon"] }[] = [
    { id: "paste", icon: ClipboardCopy },
    { id: "html", icon: Code2 },
    { id: "text", icon: Type },
    { id: "file", icon: FileCode2 },
];

/** A file name from the signature's name, safe on every system. */
export function signatureFileName(title: string): string {
    const base = title.trim().toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return `${base || "email-signature"}.html`;
}

/**
 * Getting the signature out: copied ready to paste into a mail app's signature box (the usual way),
 * or as HTML code, plain text or a file. In the same dialog frame as the CV and letter exports.
 */
export function SignatureExportDialog({ onClose, resolved, html, title }: {
    onClose: () => void;
    resolved: ResolvedSignature;
    html: string;
    title: string;
}) {
    const { t } = useTranslation();
    // Mounted only while open, so every opening starts fresh.
    const dialogRef = useDialogFocus<HTMLDivElement>(true, onClose);
    const [format, setFormat] = useState<SignatureExportFormat>("paste");
    const [status, setStatus] = useState<"idle" | "working" | "done" | "denied" | "plain">("idle");

    const cards = useMemo<ExportFormatCard<SignatureExportFormat>[]>(() => FORMATS.map((entry) => ({
        id: entry.id,
        icon: entry.icon,
        label: t(`signatures.export.${entry.id}.label`),
        description: t(`signatures.export.${entry.id}.description`),
        lossy: false,
    })), [t]);

    const selected = cards.find((card) => card.id === format) ?? cards[0];
    const hasImages = Boolean(resolved.imageUrl || resolved.bannerUrl);

    const run = async () => {
        setStatus("working");
        try {
            if (format === "paste") {
                const result = await copyRichToClipboard(html, renderSignatureText(resolved));
                setStatus(result === "rich" ? "done" : "plain");
            } else if (format === "html") {
                await copyTextToClipboard(html);
                setStatus("done");
            } else if (format === "text") {
                await copyTextToClipboard(renderSignatureText(resolved));
                setStatus("done");
            } else {
                const page = `<!doctype html>\n<html><head><meta charset="utf-8"><title>${t("signatures.export.fileTitle")}</title></head><body>\n${html}\n</body></html>\n`;
                downloadBlob(new Blob([page], { type: "text/html" }), signatureFileName(title));
                setStatus("done");
            }
        } catch (error) {
            setStatus(error instanceof ClipboardDeniedError ? "denied" : "idle");
        }
    };

    return (
        <ExportDialogFrame<SignatureExportFormat>
            dialogRef={dialogRef}
            onClose={onClose}
            formatCards={cards}
            selectedFormat={format}
            onSelectFormat={(next) => {
                setFormat(next);
                setStatus("idle");
            }}
            exporting={status === "working"}
            exportingFormat={status === "working" ? format : null}
            confirmLabel={selected.label}
            confirmText={t(format === "file" ? "signatures.export.download" : "signatures.export.copy")}
            confirmIcon={format === "file" ? Download : status === "done" ? Check : ClipboardCopy}
            confirmDisabled={status === "working"}
            onConfirm={() => void run()}
            title={t("signatures.export.title")}
            subtitle={t("signatures.export.subtitle")}
        >
            <div className="space-y-3">
                <p className="text-xs leading-relaxed text-mid">{selected.description}</p>
                {status === "done" && (
                    <p role="status" className="flex items-center gap-1.5 text-xs font-medium text-success" data-testid="signature-export-done">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t(format === "file" ? "signatures.export.downloaded" : format === "paste" ? "signatures.export.copiedPaste" : "signatures.export.copied")}
                    </p>
                )}
                {status === "plain" && <ExportNotice title={t("signatures.export.plainOnly")} body={t("signatures.export.plainOnlyHint")} testId="signature-export-plain" />}
                {status === "denied" && <ExportNotice title={t("signatures.export.denied")} body={t("signatures.export.deniedHint")} testId="signature-export-denied" />}
                {hasImages && format !== "text" && <ExportNotice title={t("signatures.export.imagesTitle")} body={t("signatures.export.imagesBody")} />}
            </div>
        </ExportDialogFrame>
    );
}

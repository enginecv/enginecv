import { z } from "zod";
import { createId } from "@/lib/id";
import { migrateDesign, signatureDesignSchema } from "./design";

/**
 * An email signature is its own document. One linked to a CV reads its contact details from that CV
 * (each can be overridden or hidden); a standalone one holds its own. A person can keep several.
 */

/**
 * Fonts every mail app has, with the stacks the signature is written with. Other fonts (the app's own
 * and those added to the font library) can be chosen too, but show only where they are installed;
 * everyone else sees the fallback.
 */
export const EMAIL_SAFE_FONTS: Record<string, string> = {
    Arial: "Arial, Helvetica, sans-serif",
    Verdana: "Verdana, Geneva, sans-serif",
    Tahoma: "Tahoma, Verdana, sans-serif",
    "Trebuchet MS": "'Trebuchet MS', Helvetica, sans-serif",
    Georgia: "Georgia, 'Times New Roman', serif",
    "Times New Roman": "'Times New Roman', Times, serif",
    "Courier New": "'Courier New', Courier, monospace",
};

/** The contact details a signature shows, in the order they are edited. */
export const DETAIL_KEYS = ["name", "title", "company", "phone", "email", "website", "address"] as const;
export type DetailKey = (typeof DETAIL_KEYS)[number];
export type SignatureDetails = Record<DetailKey, string>;

// Written out field by field: a partial schema would keep each field's "" default, and every field would look overridden.
export const detailOverridesSchema = z.object({
    name: z.string().optional(),
    title: z.string().optional(),
    company: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    website: z.string().optional(),
    address: z.string().optional(),
});
export type DetailOverrides = z.infer<typeof detailOverridesSchema>;

/**
 * A link in the CV's own shape (Personal Details): the network's name, its address, optional display
 * text and an icon choice ("auto" picks one from the name). Rows saved before links had a network
 * name take their label as the name.
 */
export const signatureLinkSchema = z.preprocess(
    (value) => {
        if (value && typeof value === "object" && !("name" in value)) {
            const legacy = value as { label?: unknown };
            return { ...value, name: typeof legacy.label === "string" && legacy.label.trim() ? legacy.label : "Website", label: "" };
        }
        return value;
    },
    z.object({
        id: z.string().default(() => createId()),
        name: z.string().default("Website"),
        url: z.string().default(""),
        label: z.string().default(""),
        icon: z.string().default("auto"),
    }),
);
export type SignatureLink = z.infer<typeof signatureLinkSchema>;

export { signatureDesignSchema, type SignatureDesign } from "./design";

export const BUTTON_KINDS = ["url", "email", "phone"] as const;
export type ButtonKind = (typeof BUTTON_KINDS)[number];

export const emailSignatureSchema = z
    .object({
        id: z.string().default(() => createId()),
        /** The signature's name in the dashboard ("Work", "Freelance"); never part of the signature. */
        title: z.string().default(""),
        cvId: z.string().nullable().default(null),
        /** Holds its own details on purpose. A linked signature is never standalone. */
        standalone: z.boolean().default(false),
        detailOverrides: detailOverridesSchema.default({}),
        /** Details left out of the signature, whatever their value. */
        hiddenDetails: z.array(z.enum(DETAIL_KEYS)).default([]),
        /** null: the CV's links (LinkedIn, GitHub, custom links). A list: these instead. */
        links: z.array(signatureLinkSchema).nullable().default(null),
        /** A public https image (photo or logo). Images are linked, never embedded: mail apps block embedded ones. */
        imageUrl: z.string().default(""),
        bannerUrl: z.string().default(""),
        /** Where the banner leads when clicked. */
        bannerHref: z.string().default(""),
        /** A call to action: a link, an email address or a phone number, by `kind`. */
        button: z.object({ kind: z.enum(BUTTON_KINDS).default("url"), label: z.string().default(""), url: z.string().default("") }).prefault({}),
        /** Plain text, shown small under the signature. */
        disclaimer: z.string().default(""),
        design: z.preprocess(migrateDesign, signatureDesignSchema).prefault({}),
        createdAt: z.number().default(() => Date.now()),
        updatedAt: z.number().default(() => Date.now()),
    })
    .superRefine((signature, ctx) => {
        if (!signature.cvId && !signature.standalone) ctx.addIssue({ code: "custom", path: ["cvId"], message: "A signature needs a linked CV, or to be standalone." });
        if (signature.standalone && signature.cvId) ctx.addIssue({ code: "custom", path: ["standalone"], message: "A standalone signature has no linked CV." });
    });
export type EmailSignature = z.infer<typeof emailSignatureSchema>;

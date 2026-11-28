import { z } from "zod";
import { createId } from "@/lib/id";

/**
 * An email signature is its own document. One linked to a CV reads its contact details from that CV
 * (each can be overridden or hidden); a standalone one holds its own. A person can keep several.
 */

export const SIGNATURE_LAYOUTS = ["classic", "sidebar", "compact"] as const;
export type SignatureLayout = (typeof SIGNATURE_LAYOUTS)[number];

/**
 * Fonts every mail app has, as the stacks the signature is written with. Web fonts do not load in
 * most mail apps, so only these are offered.
 */
export const SIGNATURE_FONTS = {
    arial: "Arial, Helvetica, sans-serif",
    verdana: "Verdana, Geneva, sans-serif",
    tahoma: "Tahoma, Verdana, sans-serif",
    trebuchet: "'Trebuchet MS', Helvetica, sans-serif",
    georgia: "Georgia, 'Times New Roman', serif",
    times: "'Times New Roman', Times, serif",
    courier: "'Courier New', Courier, monospace",
} as const;
export type SignatureFont = keyof typeof SIGNATURE_FONTS;
export const SIGNATURE_FONT_KEYS = Object.keys(SIGNATURE_FONTS) as SignatureFont[];

export const IMAGE_SHAPES = ["circle", "rounded", "square"] as const;
export type ImageShape = (typeof IMAGE_SHAPES)[number];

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

export const signatureLinkSchema = z.object({
    id: z.string().default(() => createId()),
    label: z.string().default(""),
    url: z.string().default(""),
});
export type SignatureLink = z.infer<typeof signatureLinkSchema>;

const HEX = /^#[0-9a-f]{6}$/i;

export const signatureDesignSchema = z.object({
    layout: z.enum(SIGNATURE_LAYOUTS).default("classic"),
    font: z.enum(SIGNATURE_FONT_KEYS as [SignatureFont, ...SignatureFont[]]).default("arial"),
    /** Body text size in px; the name is drawn larger. */
    fontSize: z.number().int().min(11).max(16).default(13),
    textColor: z.string().regex(HEX).default("#1f2933"),
    accentColor: z.string().regex(HEX).default("#2563eb"),
    imageShape: z.enum(IMAGE_SHAPES).default("circle"),
});
export type SignatureDesign = z.infer<typeof signatureDesignSchema>;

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
        button: z.object({ label: z.string().default(""), url: z.string().default("") }).default({ label: "", url: "" }),
        /** Plain text, shown small under the signature. */
        disclaimer: z.string().default(""),
        design: signatureDesignSchema.default({
            layout: "classic",
            font: "arial",
            fontSize: 13,
            textColor: "#1f2933",
            accentColor: "#2563eb",
            imageShape: "circle",
        }),
        createdAt: z.number().default(() => Date.now()),
        updatedAt: z.number().default(() => Date.now()),
    })
    .superRefine((signature, ctx) => {
        if (!signature.cvId && !signature.standalone) ctx.addIssue({ code: "custom", path: ["cvId"], message: "A signature needs a linked CV, or to be standalone." });
        if (signature.standalone && signature.cvId) ctx.addIssue({ code: "custom", path: ["standalone"], message: "A standalone signature has no linked CV." });
    });
export type EmailSignature = z.infer<typeof emailSignatureSchema>;

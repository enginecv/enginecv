import { defineCollections, defineConfig } from "fumadocs-mdx/config";
import { z } from "zod";

const blogLocales = ["en", "de", "bs", "fr", "es"] as const;

export const blog = defineCollections({
    type: "doc",
    dir: "content/blog",
    schema: z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        slug: z.string().regex(/^[a-z0-9-]+$/),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        author: z.string().min(1),
        tags: z.array(z.string()).default([]),
        // Translations: English posts sit at the root, others in content/blog/<locale>/.
        locale: z.enum(blogLocales).default("en"),
        // Shared by every language version of one article; defaults to the slug.
        article: z.string().regex(/^[a-z0-9-]+$/).optional(),
        // Drafts render at their address for reviewers but are noindex and unlisted.
        draft: z.boolean().default(false),
    }),
    // Exports each post's markdown (`_markdown`) so the Worker, which has no
    // file system, can count words and paragraphs.
    postprocess: { includeProcessedMarkdown: true },
});

// Section guides (feature 079): one English guide per editor section, served at /guides.
export const guides = defineCollections({
    type: "doc",
    dir: "content/guides",
    schema: z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        slug: z.string().regex(/^[a-z0-9-]+-section$/),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        author: z.string().min(1),
        tags: z.array(z.string()).default([]),
        faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).default([]),
        // Drafts render at their address for reviewers but are noindex and unlisted.
        draft: z.boolean().default(true),
    }),
    postprocess: { includeProcessedMarkdown: true },
});

export default defineConfig();

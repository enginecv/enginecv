import { Facebook, Github, Globe, Instagram, Linkedin, Twitter, Youtube, type LucideIcon } from "lucide-react";
import {
    siBehance, siBluesky, siDiscord, siDribbble, siGitbook, siGitlab, siHuggingface, siKaggle, siMedium, siOrcid,
    siQuora, siSignal, siStackoverflow, siTelegram, siThreads, siTiktok, siWechat, siWhatsapp,
    type SimpleIcon,
} from "simple-icons";
import { BRAND_ICONS, autoMatchBrandKey, makeBrandIcon, type IconComponent } from "./brand-icons";
import { CUSTOM_ICON_LUCIDE_MAP } from "./lucide-icons";

/**
 * Which icon a link shows, as one key every renderer shares: the CV preview and editor draw the icon's
 * component, and an email signature links to the PNG of the same name. Keys:
 *   social-<network>  the bundled social icons (LinkedIn, GitHub…)
 *   brand-<key>       a brand logo
 *   lucide-<value>    a generic icon
 */

export const SOCIAL_ICON_MAP: Record<string, LucideIcon> = {
    LinkedIn: Linkedin,
    GitHub: Github,
    X: Twitter,
    Twitter: Twitter,
    Facebook: Facebook,
    Instagram: Instagram,
    YouTube: Youtube,
};

/** Brand colours for the social icons (the brand logos carry their own). */
export const SOCIAL_ICON_HEX: Record<string, string> = {
    LinkedIn: "#0A66C2",
    GitHub: "#181717",
    X: "#000000",
    Twitter: "#000000",
    Facebook: "#0866FF",
    Instagram: "#E4405F",
    YouTube: "#FF0000",
};

/**
 * Logos for the other networks a link can be added as (Personal Details' list), from the bundled
 * simple-icons, so they show their logo rather than a globe. The networks above keep their icons.
 */
const SOCIAL_LOGOS: Record<string, SimpleIcon> = {
    GitBook: siGitbook, Medium: siMedium, ORCID: siOrcid, Bluesky: siBluesky, Threads: siThreads,
    Discord: siDiscord, Dribbble: siDribbble, Behance: siBehance, "Stack Overflow": siStackoverflow,
    GitLab: siGitlab, Quora: siQuora, WeChat: siWechat, "Hugging Face": siHuggingface, Kaggle: siKaggle,
    TikTok: siTiktok, Signal: siSignal, Telegram: siTelegram, WhatsApp: siWhatsapp,
};

/** Where the emailed icons live (public/email-icons/<version>/<key>.png); a new style gets a new version. */
export const EMAIL_ICON_VERSION = "v1";
/** Shown size in px (the files are twice that, for sharp screens). */
export const EMAIL_ICON_SIZE = 24;

/**
 * The icon images come in every colour and shape, each a full set in its own folder
 * (`<colour>-<shape>`). Brand: the brand's colour; mono: slate; light: white, for dark cards. With a
 * shape the glyph is white on it (dark on light); with none the glyph itself takes the colour (dark
 * grey for mono).
 */
export const EMAIL_ICON_COLORS = ["brand", "mono", "light"] as const;
export type EmailIconColor = (typeof EMAIL_ICON_COLORS)[number];
export const EMAIL_ICON_SHAPES = ["circle", "rounded", "square", "none"] as const;
export type EmailIconShape = (typeof EMAIL_ICON_SHAPES)[number];
export const EMAIL_ICON_SETS = EMAIL_ICON_COLORS.flatMap((color) => EMAIL_ICON_SHAPES.map((shape) => `${color}-${shape}` as const));

/** The address of a link's icon image, under `origin` (enginecv.app in what is copied). */
export function emailIconUrl(origin: string, key: string, color: EmailIconColor = "brand", shape: EmailIconShape = "circle"): string {
    return `${origin.replace(/\/$/, "")}/email-icons/${EMAIL_ICON_VERSION}/${color}-${shape}/${key}.png`;
}

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The icon key for a link with this network name and icon choice ("auto" picks from the name). */
export function linkIconKey(name: string, icon?: string): string {
    if (icon && icon !== "auto") {
        if (icon.startsWith("brand:")) {
            const key = icon.slice("brand:".length);
            if (BRAND_ICONS[key]) return `brand-${slug(key)}`;
        } else if (CUSTOM_ICON_LUCIDE_MAP[icon]) {
            return `lucide-${slug(icon)}`;
        }
        return "lucide-globe";
    }
    if (SOCIAL_ICON_MAP[name] || SOCIAL_LOGOS[name]) return `social-${slug(name)}`;
    const brand = autoMatchBrandKey(name);
    return brand ? `brand-${slug(brand)}` : "lucide-globe";
}

/** Every key with its component and circle colour, for drawing and for generating the PNGs. */
export function allLinkIcons(): { key: string; Comp: IconComponent; hex: string | null }[] {
    return [
        ...Object.entries(SOCIAL_ICON_MAP).map(([name, Comp]) => ({ key: `social-${slug(name)}`, Comp, hex: SOCIAL_ICON_HEX[name] ?? null })),
        ...Object.entries(SOCIAL_LOGOS).map(([name, icon]) => ({ key: `social-${slug(name)}`, Comp: makeBrandIcon(icon), hex: `#${icon.hex}` })),
        ...Object.entries(BRAND_ICONS).map(([key, entry]) => ({ key: `brand-${slug(key)}`, Comp: entry.Comp, hex: entry.hex })),
        ...Object.entries(CUSTOM_ICON_LUCIDE_MAP).map(([value, Comp]) => ({ key: `lucide-${slug(value)}`, Comp, hex: null })),
    ].filter((entry, index, list) => list.findIndex((other) => other.key === entry.key) === index);
}

const BY_KEY = new Map(allLinkIcons().map((entry) => [entry.key, entry.Comp]));

/** The component a link's icon is drawn with. */
export function linkIconComponent(name: string, icon?: string): IconComponent {
    return BY_KEY.get(linkIconKey(name, icon)) ?? Globe;
}

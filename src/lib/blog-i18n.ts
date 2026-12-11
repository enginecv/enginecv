import type { Locale } from "@/lib/i18n";

export type BlogTranslationKey =
    | "eyebrow"
    | "index.title"
    | "index.description"
    | "index.empty"
    | "index.moreEnglish"
    | "breadcrumb"
    | "author"
    | "readingTime"
    | "updated"
    | "readArticle"
    | "toc"
    | "tocNoHeadings"
    | "cta.eyebrow"
    | "cta.title"
    | "cta.description"
    | "cta.button"
    | "cta.note"
    | "draftNotice";

type BlogTranslations = Record<BlogTranslationKey, string>;

// Blog chrome copy. German uses "du" and Bosnian "vi", like the rest of the site.
const blogTranslations: Record<Locale, BlogTranslations> = {
    en: {
        "index.moreEnglish": "More posts in English",
        "index.empty": "There are no published articles in this language yet.",
        eyebrow: "EngineCV Blog",
        "index.title": "Practical resume advice, without the fluff",
        "index.description":
            "Practical CV and resume guides, template advice and ATS-friendly writing tips from the team behind EngineCV, a free resume builder that keeps your data private.",
        breadcrumb: "Blog",
        author: "Author",
        readingTime: "{minutes} min read",
        updated: "Updated {date}",
        readArticle: "Read article",
        toc: "On this page",
        tocNoHeadings: "No headings",
        "cta.eyebrow": "EngineCV",
        "cta.title": "Build your resume in minutes",
        "cta.description":
            "Create and tailor resumes locally, keep your data on your device, and export when you are ready.",
        "cta.button": "Create your CV with EngineCV",
        "cta.note": "No account, no signup. Just open the builder.",
        draftNotice: "Draft under review: this translation isn't published yet and may still change.",
    },
    bs: {
        "index.moreEnglish": "Više članaka na engleskom",
        "index.empty": "Na ovom jeziku još nema objavljenih članaka.",
        eyebrow: "EngineCV Blog",
        "index.title": "Praktični savjeti za CV, bez prazne priče",
        "index.description":
            "Vodiči, predlošci i ATS savjeti za pisanje koji vam pomažu da dođete do više intervjua.",
        breadcrumb: "Blog",
        author: "Autor",
        readingTime: "{minutes} min čitanja",
        updated: "Ažurirano {date}",
        readArticle: "Pročitajte članak",
        toc: "Na ovoj stranici",
        tocNoHeadings: "Nema naslova",
        "cta.eyebrow": "EngineCV",
        "cta.title": "Napravite svoj CV za nekoliko minuta",
        "cta.description":
            "Kreirajte i prilagodite CV lokalno, zadržite podatke na svom uređaju i izvezite kada budete spremni.",
        "cta.button": "Kreirajte svoj CV uz EngineCV",
        "cta.note": "Nema naloga ni registracije. Otvori uređivač i počni.",
        draftNotice: "Nacrt u pregledu: ovaj prijevod još nije objavljen i može se još mijenjati.",
    },
    de: {
        "index.moreEnglish": "Weitere Artikel auf Englisch",
        "index.empty": "In dieser Sprache gibt es noch keine veröffentlichten Artikel.",
        eyebrow: "EngineCV Blog",
        "index.title": "Praktische Lebenslauf-Tipps, ohne leere Phrasen",
        "index.description":
            "Leitfäden, Vorlagen und ATS-taugliche Schreibtipps, die dir zu mehr Vorstellungsgesprächen verhelfen.",
        breadcrumb: "Blog",
        author: "Autor",
        readingTime: "{minutes} Min. Lesezeit",
        updated: "Aktualisiert am {date}",
        readArticle: "Artikel lesen",
        toc: "Auf dieser Seite",
        tocNoHeadings: "Keine Überschriften",
        "cta.eyebrow": "EngineCV",
        "cta.title": "Erstelle deinen Lebenslauf in wenigen Minuten",
        "cta.description":
            "Erstelle und passe Lebensläufe lokal an, behalte deine Daten auf deinem Gerät und exportiere, sobald du bereit bist.",
        "cta.button": "Lebenslauf mit EngineCV erstellen",
        "cta.note": "Für den Editor brauchst du kein Konto.",
        draftNotice: "Entwurf in Prüfung: Diese Übersetzung ist noch nicht veröffentlicht und kann sich noch ändern.",
    },
    fr: {
        "index.moreEnglish": "Plus d’articles en anglais",
        "index.empty": "Aucun article n’a encore été publié dans cette langue.",
        eyebrow: "Blog EngineCV",
        "index.title": "Des conseils CV pratiques, sans blabla",
        "index.description":
            "Guides, modèles et conseils de rédaction pensés pour les ATS, pour décrocher plus d'entretiens.",
        breadcrumb: "Blog",
        author: "Auteur",
        readingTime: "{minutes} min de lecture",
        updated: "Mis à jour le {date}",
        readArticle: "Lire l'article",
        toc: "Sur cette page",
        tocNoHeadings: "Aucun titre",
        "cta.eyebrow": "EngineCV",
        "cta.title": "Créez votre CV en quelques minutes",
        "cta.description":
            "Créez et adaptez vos CV localement, gardez vos données sur votre appareil et exportez quand vous êtes prêt.",
        "cta.button": "Créer votre CV avec EngineCV",
        "cta.note": "Aucun compte n'est requis pour l'éditeur.",
        draftNotice: "Brouillon en relecture : cette traduction n'est pas encore publiée et peut encore changer.",
    },
    es: {
        "index.moreEnglish": "Más artículos en inglés",
        "index.empty": "Todavía no hay artículos publicados en este idioma.",
        eyebrow: "Blog de EngineCV",
        "index.title": "Consejos prácticos para tu currículum, sin relleno",
        "index.description":
            "Guías, plantillas y consejos de redacción pensados para ATS para conseguir más entrevistas.",
        breadcrumb: "Blog",
        author: "Autor",
        readingTime: "{minutes} min de lectura",
        updated: "Actualizado el {date}",
        readArticle: "Leer artículo",
        toc: "En esta página",
        tocNoHeadings: "Sin encabezados",
        "cta.eyebrow": "EngineCV",
        "cta.title": "Crea tu currículum en minutos",
        "cta.description":
            "Crea y adapta currículums localmente, mantén tus datos en tu dispositivo y exporta cuando estés listo.",
        "cta.button": "Crea tu CV con EngineCV",
        "cta.note": "No necesitas cuenta para usar el editor.",
        draftNotice: "Borrador en revisión: esta traducción aún no está publicada y puede cambiar.",
    },
};

export function translateBlog(locale: Locale, key: BlogTranslationKey, params?: Record<string, string | number>) {
    let value = blogTranslations[locale]?.[key] || blogTranslations.en[key];

    if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
            value = value.replace(`{${paramKey}}`, String(paramValue));
        }
    }

    return value;
}

/** Every chrome key per locale, for tests. */
export function blogTranslationEntries(): Array<[Locale, BlogTranslationKey, string]> {
    return Object.entries(blogTranslations).flatMap(([locale, entries]) =>
        Object.entries(entries).map(([key, value]) => [locale as Locale, key as BlogTranslationKey, value] as [Locale, BlogTranslationKey, string]));
}

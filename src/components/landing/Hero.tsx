"use client";

import { IntentPrefetchLink } from "@/components/ui/IntentPrefetchLink";
import { AppEntryLink } from "@/components/ui/AppEntryLink";
import { getExportFormatClaimParams } from "@/lib/export-formats";
import { SOURCE_REPO_URL } from "@/lib/contact";
import { useTranslation } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/app-version";
import { ArrowRight, Check, Github } from "lucide-react";
import { LazyWorkbenchDemo } from "./LazyWorkbenchDemo";
import { localizedPath } from "@/lib/i18n/locales";
import { GALLERY_PATH } from "@/lib/templates/gallery";

export function Hero() {
  const { t, locale } = useTranslation();
  const formatParams = getExportFormatClaimParams(t);

  const trustItems = [
    t("landing.hero.badgePdfFree"),
    `${t("hero.noPrefix")} ${t("hero.noTermAccount")}`,
    `${t("hero.noPrefix")} ${t("hero.noTermPaywall")}`,
    t("landing.hero.badgePdf", formatParams),
    t("landing.hero.badgeBrowser"),
  ];

  return (
    <section className="relative overflow-hidden border-b border-edge px-6 pb-20 pt-14 sm:pb-24 sm:pt-20">
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:gap-12">
        <div className="min-w-0 text-left">
          <div className="mb-8 flex items-center gap-3 font-[family-name:var(--font-geist-mono)] text-xs text-accent">
            <span className="h-px w-8 bg-accent" aria-hidden="true" />
            {t("landing.hero.workbenchKicker")} · v{APP_VERSION}
          </div>

          <h1
            data-testid="hero-headline"
            className="display-heading max-w-3xl text-balance text-[clamp(2.25rem,7.5vw,3.5rem)] xl:text-[3.125rem] text-strong"
          >
            <AccentPhrase text={t("hero.headline")} accent={t("hero.headlineAccent")} />
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-mid">
            {t("landing.hero.description1")}
          </p>

          <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <AppEntryLink
              href="/dashboard"
              className="inline-flex whitespace-nowrap min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl bg-accent px-5 text-base font-medium text-surface-0 transition-[background-color,transform] hover:bg-accent-soft active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {t("hero.startBuilding")}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </AppEntryLink>
            <IntentPrefetchLink
              href={localizedPath(GALLERY_PATH, locale)}
              className="inline-flex whitespace-nowrap min-h-12 touch-manipulation items-center justify-center rounded-lg px-3 text-base font-medium text-mid underline decoration-edge-strong underline-offset-4 transition-colors hover:text-strong hover:decoration-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {t("hero.viewTemplates")}
            </IntentPrefetchLink>
          </div>

          <div
            className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-edge pt-6 text-sm text-mid"
            data-testid="landing-hero-proof-line"
          >
            {trustItems.map((item) => (
              <div key={item} className="inline-flex items-center gap-2 whitespace-nowrap">
                <Check className="h-4 w-4 shrink-0 text-dim" strokeWidth={1.75} aria-hidden="true" />
                {item}
              </div>
            ))}
            <a
              href={SOURCE_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 whitespace-nowrap transition-colors hover:text-strong focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Github className="h-4 w-4 shrink-0 text-dim" strokeWidth={1.75} aria-hidden="true" />
              {t("landing.hero.badgeOpenSource")}
            </a>
          </div>

          <p className="mt-5 max-w-xl text-sm leading-6 text-dim">
            {t("landing.hero.openSource")}{" "}
            <a
              href={SOURCE_REPO_URL}
              target="_blank"
              rel="noreferrer"
              data-testid="landing-hero-source-link"
              className="inline-flex items-center gap-1.5 font-medium text-bright underline decoration-edge-strong underline-offset-4 transition-colors hover:text-accent focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Github className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {t("landing.hero.openSourceLink")}
            </a>
          </p>
        </div>

        {/* Crop marks frame the template sheets like a proof on the press. */}
        <div className="crop-marks min-w-0 p-3 sm:p-4">
          <LazyWorkbenchDemo />
        </div>
      </div>
    </section>
  );
}

/** Sets the locale's accent phrase in the accent ink; falls back to plain text if a translation drops it. */
function AccentPhrase({ text, accent }: { text: string; accent: string }) {
  const at = accent ? text.indexOf(accent) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-accent">{accent}</span>
      {text.slice(at + accent.length)}
    </>
  );
}

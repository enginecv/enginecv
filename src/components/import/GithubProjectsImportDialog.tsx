"use client";

import { Github, Loader2, ShieldCheck } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "@/lib/i18n";
import { createId } from "@/lib/id";
import { createGithubProvider, type GithubProvider } from "@/lib/import/github";
import { appendGithubProjects, existingGithubRepoKeys, githubRepoKey, parseGithubRepoInput } from "@/lib/import/github-projects";
import { ImportError, type NormalizedRepository } from "@/lib/import/provider";
import type { Resume } from "@/lib/schema";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { RepoPicker } from "./RepoPicker";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface GithubProjectsImportDialogProps {
    existingProjects: Resume["projects"];
    onApply: (projects: Resume["projects"]) => void;
    onClose: () => void;
    /** Tests inject a fake; otherwise each lookup gets a fresh provider and its own request budget. */
    createProvider?: () => GithubProvider;
}

interface Lookup {
    provider: GithubProvider;
    owner: string;
    repos: NormalizedRepository[];
    truncated: boolean;
    alreadyAdded: number;
}

type Phase = "input" | "fetching" | "picking" | "adding";

/** Mounted only while open: adds public repositories to the current CV's Projects. */
export function GithubProjectsImportDialog({
    existingProjects,
    onApply,
    onClose,
    createProvider = () => createGithubProvider(),
}: GithubProjectsImportDialogProps) {
    const { t } = useTranslation();
    const [query, setQuery] = useState("");
    const [phase, setPhase] = useState<Phase>("input");
    const [lookup, setLookup] = useState<Lookup | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [error, setError] = useState<string | null>(null);
    const busy = phase === "fetching" || phase === "adding";
    const existingKeys = useMemo(() => existingGithubRepoKeys(existingProjects), [existingProjects]);

    const describeError = (cause: unknown, subject: string) => {
        if (!(cause instanceof ImportError)) return t("githubImport.errorNetwork");
        if (cause.kind === "not-found") return t("githubProjects.notFound", { query: subject });
        if (cause.kind === "rate-limited") {
            return cause.resetAt
                ? `${t("githubImport.errorRateLimited")} ${t("githubImport.errorRateLimitReset", { time: cause.resetAt.toLocaleTimeString() })}`
                : t("githubImport.errorRateLimited");
        }
        return t("githubImport.errorNetwork");
    };

    const handleFind = async (event: FormEvent) => {
        event.preventDefault();
        setError(null);
        const ref = parseGithubRepoInput(query);
        const provider = createProvider();
        const username = ref ? null : provider.canonicalizeInput(query);
        if (!ref && !username) {
            setError(t("githubProjects.invalidInput"));
            return;
        }

        setPhase("fetching");
        try {
            const found = ref
                ? { repos: [await provider.fetchRepository(ref.owner, ref.repo)], truncated: false }
                : await provider.fetchRepositories(username!);
            const fresh = found.repos.filter((repo) => !existingKeys.has(githubRepoKey(repo.url) ?? ""));
            setLookup({
                provider,
                owner: ref?.owner ?? username!,
                repos: fresh,
                truncated: found.truncated,
                alreadyAdded: found.repos.length - fresh.length,
            });
            // A named repository is what the user asked for; a profile listing starts empty.
            setSelected(new Set(ref ? fresh.map((repo) => repo.name) : []));
            setPhase("picking");
        } catch (cause) {
            setError(describeError(cause, ref ? `${ref.owner}/${ref.repo}` : username!));
            setPhase("input");
        }
    };

    const handleAdd = async () => {
        if (!lookup) return;
        setPhase("adding");
        const chosen = lookup.repos.filter((repo) => selected.has(repo.name));
        // Never throws: failed lookups fall back to each repository's primary language.
        const languages = await lookup.provider.fetchLanguages(lookup.owner, chosen.map((repo) => repo.name));
        const { projects } = appendGithubProjects(existingProjects, chosen, { languages, createId });
        onApply(projects);
        onClose();
    };

    const toggle = (name: string) => {
        setSelected((current) => {
            const next = new Set(current);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });
    };

    return (
        <Dialog onClose={busy ? undefined : onClose} layer={220} aria-labelledby="github-projects-title" data-testid="github-projects-dialog" className="flex max-h-[calc(100vh-1.5rem)] max-w-2xl flex-col p-5 sm:p-7">
                <DialogClose onClick={onClose} disabled={busy} label={t("githubImport.close")} />

                <div className="mb-4 flex shrink-0 items-start gap-3 pr-8">
                    <div className="rounded-xl bg-edge p-2.5">
                        <Github className="h-5 w-5 text-accent" />
                    </div>
                    <div className="min-w-0">
                        <h2 id="github-projects-title" className="text-xl font-semibold text-strong">
                            {t("githubProjects.title")}
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-dim">{t("githubProjects.subtitle")}</p>
                    </div>
                </div>

                <p data-testid="github-projects-network-notice" className="mb-4 flex shrink-0 gap-2 rounded-xl border border-edge bg-surface-1 p-3 text-xs leading-5 text-mid">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {t("githubImport.networkNotice")}
                </p>

                <form onSubmit={(event) => void handleFind(event)} className="shrink-0 space-y-2">
                    <Label htmlFor="github-projects-input">
                        {t("githubProjects.inputLabel")}
                    </Label>
                    <div className="flex gap-2">
                        <input
                            id="github-projects-input"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={t("githubProjects.inputPlaceholder")}
                            disabled={busy}
                            autoComplete="off"
                            spellCheck={false}
                            data-testid="github-projects-input"
                            className={fieldClass("min-w-0 flex-1")}
                        />
                        <Button
                            type="submit"
                            disabled={busy || !query.trim()}
                            data-testid="github-projects-find"
                            variant="secondary"
                        >
                            {phase === "fetching" && <Loader2 className="h-4 w-4 animate-spin" />}
                            {t("githubProjects.find")}
                        </Button>
                    </div>
                    {error && (
                        <p role="alert" data-testid="github-projects-error" className="text-xs text-danger-soft">
                            {error}
                        </p>
                    )}
                </form>

                {lookup && phase !== "fetching" && (
                    <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto">
                        {lookup.alreadyAdded > 0 && (
                            <p data-testid="github-projects-already-added" className="text-xs text-faint">
                                {t("githubProjects.alreadyAdded", { count: lookup.alreadyAdded })}
                            </p>
                        )}
                        {lookup.repos.length === 0 && lookup.alreadyAdded > 0 ? (
                            <p className="rounded-xl border border-edge bg-surface-1 p-4 text-sm text-mid">{t("githubProjects.allAdded")}</p>
                        ) : (
                            <RepoPicker
                                repos={lookup.repos}
                                selectedNames={selected}
                                truncated={lookup.truncated}
                                onToggle={toggle}
                                onSelectAll={() => setSelected(new Set(lookup.repos.map((repo) => repo.name)))}
                                onClearAll={() => setSelected(new Set())}
                            />
                        )}
                    </div>
                )}

                <div className="mt-5 flex shrink-0 justify-end gap-2">
                    <Button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        variant="secondary"
                    >
                        {t("githubImport.cancel")}
                    </Button>
                    <button
                        type="button"
                        onClick={() => void handleAdd()}
                        disabled={busy || !lookup || selected.size === 0}
                        data-testid="github-projects-add"
                        className="flex h-10 items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 text-sm font-medium text-accent transition-colors hover:bg-accent/15 disabled:opacity-40"
                    >
                        {phase === "adding" && <Loader2 className="h-4 w-4 animate-spin" />}
                        {t("githubProjects.add", { count: selected.size })}
                    </button>
                </div>
        </Dialog>
    );
}

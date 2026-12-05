"use client";

import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createId } from "@/lib/id";
import { OptionSelect } from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";
import { REPO_PLATFORMS, detectPlatform, type RepoPlatformKey } from "@/lib/repo-links";
import type { ProjectRepo } from "@/lib/schema";
import { RepoIcon } from "./RepoBadge";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface RepoLinksEditorProps {
    repos: ProjectRepo[];
    onChange: (next: ProjectRepo[]) => void;
}

function createEmptyRepo(): ProjectRepo {
    return { id: createId(), url: "", platform: "auto", label: "" };
}

export function RepoLinksEditor({ repos, onChange }: RepoLinksEditorProps) {
    const { t } = useTranslation();
    const platforms = useMemo(
        () => [
            { value: "auto", label: t("editor.repoPlatformAuto") },
            ...REPO_PLATFORMS.map((p) => ({ value: p.key, label: p.label })),
            { value: "other", label: t("editor.repoPlatformOther") },
        ],
        [t]
    );

    const updateRepo = (index: number, patch: Partial<ProjectRepo>) => {
        const next = repos.slice();
        next[index] = { ...next[index], ...patch };
        onChange(next);
    };

    const removeRepo = (index: number) => {
        onChange(repos.filter((_, i) => i !== index));
    };

    const addRepo = () => {
        onChange([...repos, createEmptyRepo()]);
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label>
                    {t("editor.repoLinks")}
                </Label>
                <span className="text-xs text-faint">{t("editor.repoLinksHint")}</span>
            </div>

            {repos.length > 0 && (
                <div className="space-y-2">
                    {repos.map((repo, index) => {
                        const resolvedPlatform: RepoPlatformKey =
                            repo.platform && repo.platform !== "auto"
                                ? (repo.platform as RepoPlatformKey)
                                : detectPlatform(repo.url).key;
                        return (
                            <div
                                key={repo.id}
                                className="rounded-xl border border-edge bg-surface-1 p-3 space-y-2"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-4 border border-edge text-bright">
                                        <RepoIcon platform={resolvedPlatform} className="h-4 w-4" />
                                    </div>
                                    <input
                                        type="url"
                                        value={repo.url}
                                        onChange={(e) => updateRepo(index, { url: e.target.value })}
                                        placeholder={t("editor.repoUrlPlaceholder")}
                                        className={fieldClass("flex-1 min-w-0")}
                                    />
                                    <Button
                                        type="button"
                                        onClick={() => removeRepo(index)}
                                        aria-label={t("editor.repoRemove")}
                                        variant="secondary" size="icon-sm" className="hover:text-danger hover:border-danger/60"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    <OptionSelect
                                        value={repo.platform || "auto"}
                                        options={platforms}
                                        onChange={(platform) => updateRepo(index, { platform })}
                                    />
                                    <input
                                        type="text"
                                        value={repo.label || ""}
                                        onChange={(e) => updateRepo(index, { label: e.target.value })}
                                        placeholder={t("editor.repoLabelPlaceholder")}
                                        className={fieldClass("min-h-8 px-2.5 py-1 text-xs w-auto")}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <button
                type="button"
                onClick={addRepo}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-surface-1 border border-dashed border-faint rounded-xl text-xs font-medium text-accent hover:text-accent-soft hover:border-accent transition-colors"
            >
                <Plus className="w-3.5 h-3.5" />
                {t("editor.repoAdd")}
            </button>
        </div>
    );
}

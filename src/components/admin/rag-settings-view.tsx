"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiGet, apiSend } from "@/lib/api";
import { describeAdminError } from "@/lib/admin-api";
import { draftFrom, RAG_FIELDS, RAG_KEYS, readRagSettings, toRagBody, type RagDraft, type RagKey, type RagSettings } from "@/lib/rag-settings";
import { ErrorLine, LoadingRows, Panel } from "./common";

const GROUPS = [
  { id: "chunking", title: "Document chunking", description: "Used when a document is uploaded. Already indexed documents keep their pieces until they are uploaded again." },
  { id: "retrieval", title: "Retrieval", description: "Used for every chat answer that searches documents. Takes effect immediately." },
] as const;

/** ADMIN only. Edits site-wide RAG values that previously had to be set in the rag_agent / backend .env files. */
export function RagSettingsView({ initial }: { initial?: RagSettings }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "rag-settings"], queryFn: async () => readRagSettings(await apiGet("/api/admin/rag-settings")), ...(initial ? { initialData: initial } : {}) });
  const [edited, setDraft] = useState<RagDraft | null>(null);
  const [errors, setErrors] = useState<Partial<Record<RagKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const draft = edited ?? (q.data ? draftFrom(q.data) : null);

  const save = useMutation({
    mutationFn: async (body: Record<RagKey, number | null>) => readRagSettings(await apiSend("PUT", "/api/admin/rag-settings", body)),
    onSuccess: (s) => {
      qc.setQueryData(["admin", "rag-settings"], s);
      setDraft(draftFrom(s));
      setErrors({});
      setFormError(null);
      toast.success("RAG settings saved");
    },
    onError: (e) => {
      if (e instanceof ApiError && Object.keys(e.fields).length) setErrors(e.fields as Partial<Record<RagKey, string>>);
      setFormError(describeAdminError(e));
    },
  });

  if (q.isLoading) return <Panel id="rag-h" title="RAG settings"><LoadingRows rows={5} /></Panel>;
  if (q.isError || !q.data || !draft) return <Panel id="rag-h" title="RAG settings"><ErrorLine message={describeAdminError(q.error)} /></Panel>;
  const s: RagSettings = q.data;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = toRagBody(draft, s);
    if ("errors" in r) { setErrors(r.errors); setFormError("Please fix the highlighted fields."); return; }
    save.mutate(r.body);
  };
  const set = (k: RagKey, v: string) => { setDraft({ ...draft, [k]: v }); setErrors({ ...errors, [k]: undefined }); };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate data-testid="rag-settings-form">
      <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm">
        These values apply to the whole website. Leave a field empty to use the deployment default (shown under each field). Secrets such as API keys
        and database URLs stay in the server environment and are never editable here. Each user still chooses their own model, embedding model and
        embedding dimension in <strong>Settings → AI connection</strong>.
      </p>
      {GROUPS.map((g) => (
        <Panel key={g.id} id={`rag-${g.id}`} title={g.title} description={g.description}>
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            {RAG_KEYS.filter((k) => RAG_FIELDS[k].group === g.id).map((k) => {
              const f = RAG_FIELDS[k];
              const id = `rag-field-${k}`;
              const err = errors[k];
              return (
                <div key={k} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={id}>{f.label}</Label>
                    {draft[k] !== "" && (
                      <button type="button" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => set(k, "")}>
                        <RotateCcw className="size-3" aria-hidden /> Use default
                      </button>
                    )}
                  </div>
                  <Input
                    id={id}
                    name={k}
                    type="number"
                    inputMode="decimal"
                    min={s.limits[k].min}
                    max={s.limits[k].max}
                    step={f.step}
                    placeholder={String(s.defaults[k])}
                    value={draft[k]}
                    onChange={(e) => set(k, e.target.value)}
                    aria-invalid={err ? true : undefined}
                    aria-describedby={`${id}-help${err ? ` ${id}-err` : ""}`}
                  />
                  <p id={`${id}-help`} className="text-xs text-muted-foreground">
                    {f.help} Default {s.defaults[k]}, allowed {s.limits[k].min}–{s.limits[k].max}.
                  </p>
                  {err && <p id={`${id}-err`} className="text-xs font-medium text-destructive" role="alert">{err}</p>}
                </div>
              );
            })}
          </div>
        </Panel>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Save settings
        </Button>
        {s.updatedAt && <span className="text-xs text-muted-foreground">Last saved {new Date(s.updatedAt).toLocaleString()}</span>}
        {formError && <span className="text-sm text-destructive" role="alert">{formError}</span>}
      </div>
    </form>
  );
}

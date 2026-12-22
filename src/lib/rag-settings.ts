/**
 * Admin → RAG settings (backend docs/RAG_SETTINGS_SPEC.md). Site-wide chunking/retrieval values that used to live only in .env.
 * The backend validates everything again; these helpers only read its response and give early, friendly form errors.
 */

export type RagKey = "chunkTargetChars" | "chunkOverlapChars" | "retrievalTopK" | "retrievalMinSimilarity" | "retrievalMaxContextChars";
export type RagValues = Record<RagKey, number>;
export type RagSettings = {
  values: RagValues;
  defaults: RagValues;
  overridden: Record<RagKey, boolean>;
  limits: Record<RagKey, { min: number; max: number }>;
  updatedAt: string | null;
};

export const RAG_KEYS: RagKey[] = ["chunkTargetChars", "chunkOverlapChars", "retrievalTopK", "retrievalMinSimilarity", "retrievalMaxContextChars"];

export const RAG_FIELDS: Record<RagKey, { label: string; help: string; step: number; group: "chunking" | "retrieval" }> = {
  chunkTargetChars: { label: "Chunk size (characters)", help: "How much text goes into one searchable piece. Smaller = more precise matches, larger = more context per piece.", step: 100, group: "chunking" },
  chunkOverlapChars: { label: "Chunk overlap (characters)", help: "Text repeated between neighbouring pieces so a sentence is not cut in half. Must be smaller than the chunk size.", step: 50, group: "chunking" },
  retrievalTopK: { label: "Passages per answer", help: "How many of the best-matching pieces are given to the AI for each question.", step: 1, group: "retrieval" },
  retrievalMinSimilarity: { label: "Minimum match score", help: "Pieces less similar than this (0 to 0.95) are ignored. Higher = stricter, fewer but more relevant passages.", step: 0.05, group: "retrieval" },
  retrievalMaxContextChars: { label: "Maximum context (characters)", help: "Upper limit on document text sent to the AI with one question.", step: 500, group: "retrieval" },
};

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function readRagSettings(body: unknown): RagSettings {
  const s = rec(rec(body).settings);
  const pick = (o: unknown) => Object.fromEntries(RAG_KEYS.map((k) => [k, num(rec(o)[k])])) as RagValues;
  const limits = rec(s.limits);
  return {
    values: pick(s.values),
    defaults: pick(s.defaults),
    overridden: Object.fromEntries(RAG_KEYS.map((k) => [k, rec(s.overridden)[k] === true])) as Record<RagKey, boolean>,
    limits: Object.fromEntries(RAG_KEYS.map((k) => [k, { min: num(rec(limits[k]).min), max: num(rec(limits[k]).max) }])) as RagSettings["limits"],
    updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : null,
  };
}

/** Form text per field: "" means "use the deployment default". */
export type RagDraft = Record<RagKey, string>;

export function draftFrom(s: RagSettings): RagDraft {
  return Object.fromEntries(RAG_KEYS.map((k) => [k, s.overridden[k] ? String(s.values[k]) : ""])) as RagDraft;
}

/** Validates a draft; returns the PUT body (null = reset to default) or per-field messages. */
export function toRagBody(draft: RagDraft, s: Pick<RagSettings, "limits" | "defaults">): { body: Record<RagKey, number | null> } | { errors: Partial<Record<RagKey, string>> } {
  const errors: Partial<Record<RagKey, string>> = {};
  const body = {} as Record<RagKey, number | null>;
  for (const k of RAG_KEYS) {
    const raw = draft[k].trim();
    if (raw === "") { body[k] = null; continue; }
    const n = Number(raw);
    const { min, max } = s.limits[k];
    if (!Number.isFinite(n)) errors[k] = "Enter a number.";
    else if (k !== "retrievalMinSimilarity" && !Number.isInteger(n)) errors[k] = "Enter a whole number.";
    else if (n < min || n > max) errors[k] = `Must be between ${min} and ${max}.`;
    else body[k] = n;
  }
  const target = body.chunkTargetChars ?? s.defaults.chunkTargetChars;
  const overlap = body.chunkOverlapChars ?? s.defaults.chunkOverlapChars;
  if (!errors.chunkTargetChars && !errors.chunkOverlapChars && overlap >= target) errors.chunkOverlapChars = "Must be smaller than the chunk size.";
  return Object.keys(errors).length ? { errors } : { body };
}

import { describe, expect, it } from "vitest";
import { draftFrom, readRagSettings, toRagBody } from "@/lib/rag-settings";

const api = {
  settings: {
    values: { chunkTargetChars: 1500, chunkOverlapChars: 400, retrievalTopK: 6, retrievalMinSimilarity: 0.3, retrievalMaxContextChars: 12000 },
    defaults: { chunkTargetChars: 3200, chunkOverlapChars: 400, retrievalTopK: 6, retrievalMinSimilarity: 0.3, retrievalMaxContextChars: 12000 },
    overridden: { chunkTargetChars: true, chunkOverlapChars: false, retrievalTopK: false, retrievalMinSimilarity: false, retrievalMaxContextChars: false },
    limits: {
      chunkTargetChars: { min: 400, max: 12000 }, chunkOverlapChars: { min: 0, max: 4000 }, retrievalTopK: { min: 1, max: 20 },
      retrievalMinSimilarity: { min: 0, max: 0.95 }, retrievalMaxContextChars: { min: 1000, max: 60000 },
    },
    updatedAt: "2026-12-22T10:00:00.000Z",
  },
};

describe("RAG settings helpers", () => {
  it("reads the API shape and tolerates garbage", () => {
    const s = readRagSettings(api);
    expect(s.values.chunkTargetChars).toBe(1500);
    expect(s.overridden.chunkTargetChars).toBe(true);
    expect(s.limits.retrievalTopK).toEqual({ min: 1, max: 20 });
    expect(readRagSettings(null).updatedAt).toBeNull();
  });

  it("only overridden fields are pre-filled; empty means default", () => {
    const d = draftFrom(readRagSettings(api));
    expect(d).toEqual({ chunkTargetChars: "1500", chunkOverlapChars: "", retrievalTopK: "", retrievalMinSimilarity: "", retrievalMaxContextChars: "" });
    expect(toRagBody(d, readRagSettings(api))).toEqual({ body: { chunkTargetChars: 1500, chunkOverlapChars: null, retrievalTopK: null, retrievalMinSimilarity: null, retrievalMaxContextChars: null } });
  });

  it("flags out-of-range, non-integer and overlap >= chunk size", () => {
    const s = readRagSettings(api);
    const base = draftFrom(s);
    expect(toRagBody({ ...base, retrievalTopK: "50" }, s)).toEqual({ errors: { retrievalTopK: "Must be between 1 and 20." } });
    expect(toRagBody({ ...base, retrievalTopK: "2.5" }, s)).toEqual({ errors: { retrievalTopK: "Enter a whole number." } });
    expect(toRagBody({ ...base, retrievalMinSimilarity: "0.45" }, s)).toHaveProperty("body.retrievalMinSimilarity", 0.45);
    // default overlap (400) vs a chunk size of 400
    expect(toRagBody({ ...base, chunkTargetChars: "400" }, s)).toEqual({ errors: { chunkOverlapChars: "Must be smaller than the chunk size." } });
  });
});

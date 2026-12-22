import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const { fallbackDemoAccount } = await import("@/lib/server/backend");

describe("fallbackDemoAccount", () => {
  it("defaults to the backend's demo credentials", () => {
    expect(fallbackDemoAccount({})).toEqual({ email: "demo@example.com", password: "demo1234" });
  });

  it("uses configured values", () => {
    expect(fallbackDemoAccount({ DEMO_ACCOUNT_EMAIL: " try@studyforge.test ", DEMO_ACCOUNT_PASSWORD: "x1" })).toEqual({ email: "try@studyforge.test", password: "x1" });
  });

  it.each(["false", "0", "no", "OFF", '"False"'])("is off when DEMO_ACCOUNT_ENABLED=%s", (v) => {
    expect(fallbackDemoAccount({ DEMO_ACCOUNT_ENABLED: v })).toBeNull();
  });
});

import type { Metadata } from "next";
import { RagSettingsView } from "@/components/admin/rag-settings-view";
import { readRagSettings } from "@/lib/rag-settings";
import { backendJson, requireMe } from "@/lib/server/backend";

export const metadata: Metadata = { title: "Admin · RAG settings" };
export const dynamic = "force-dynamic";

// ADMIN only: the backend answers 404 to SUPPORT and everyone else, which this server fetch turns into a 404 page.
export default async function AdminRagSettingsPage() {
  await requireMe("/admin/rag");
  return <RagSettingsView initial={readRagSettings(await backendJson<unknown>("/api/admin/rag-settings"))} />;
}

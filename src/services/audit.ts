import { getJSON } from "./api";

export type AuditEntry = {
  id: number;
  created_at: string;
  user_id: number | null;
  user_email: string | null;
  action: string;
  detail: string | null;
};

export function listAudit(params: { action?: string; user_email?: string; limit?: number } = {}) {
  const q = new URLSearchParams();
  if (params.action) q.set("action", params.action);
  if (params.user_email) q.set("user_email", params.user_email);
  if (params.limit) q.set("limit", String(params.limit));
  const qs = q.toString();
  return getJSON<AuditEntry[]>(`/audit/${qs ? `?${qs}` : ""}`);
}

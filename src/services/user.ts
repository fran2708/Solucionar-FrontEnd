import { BASE_URL } from "./api";
import { getToken } from "./api";
import type { GroupPublic } from "./groups";

export type DocumentType = "DNI" | "PASAPORTE" | "CUIT" | "CUIL";

export type UserProfile = {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  province?: string | null;
  city?: string | null;
  role: string;
  tipo_documento?: DocumentType | null;
  nro_documento?: string | null;
  fecha_nacimiento?: string | null;
  ultimo_acceso?: string | null;
  motivo_bloqueo?: string | null;
  groups?: GroupPublic[];
};

export function hasAction(profile: Pick<UserProfile, "groups"> | null | undefined, actionKey: string): boolean {
  const [modulo, name] = actionKey.split(":", 2);
  return Boolean(
    profile?.groups?.some(
      (group) => group.active && group.actions.some((action) => action.modulo === modulo && action.name === name),
    ),
  );
}

export async function getMyProfile(): Promise<UserProfile> {
  const token = getToken();
  if (!token) throw new Error("No token");
  const res = await fetch(`${BASE_URL}/users/me/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export type UserProfileUpdate = {
  full_name?: string | null;
  phone?: string | null;
  province?: string | null;
  city?: string | null;
  tipo_documento?: DocumentType | null;
  nro_documento?: string | null;
  fecha_nacimiento?: string | null;
};

export async function updateMyProfile(payload: UserProfileUpdate): Promise<UserProfile> {
  const token = getToken();
  if (!token) throw new Error("No token");
  const res = await fetch(`${BASE_URL}/users/me/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status}: ${txt}`);
  }
  return res.json();
}

export async function getMyHistory() {
  const token = getToken();
  if (!token) throw new Error("No token");
  const res = await fetch(`${BASE_URL}/users/me/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

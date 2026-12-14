import { getJSON, putJSON, postJSON } from "./api";
import type { GroupPublic } from "./groups";
import type { DocumentType } from "./user";

export type AdminUserSummary = {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  phone: string | null;
  province: string | null;
  city: string | null;
  tipo_documento: DocumentType | null;
  nro_documento: string | null;
  fecha_nacimiento: string | null;
  motivo_bloqueo: string | null;
  groups: GroupPublic[];
};

export const listAllUsers = () => getJSON<AdminUserSummary[]>("/users/");

export type AdminUserUpdate = Partial<Pick<AdminUserSummary, "full_name" | "email" | "phone" | "province" | "city" | "tipo_documento" | "nro_documento" | "fecha_nacimiento">>;

export const updateUser = (userId: number, payload: AdminUserUpdate) => putJSON<AdminUserSummary>(`/users/${userId}`, payload);
export const resetUserPassword = (userId: number) => postJSON<{ temporary_password: string }>(`/users/${userId}/reset-password`, {});

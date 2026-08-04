import { getJSON } from "./api";
import type { GroupPublic } from "./groups";

export type AdminUserSummary = {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  motivo_bloqueo: string | null;
  groups: GroupPublic[];
};

export const listAllUsers = () => getJSON<AdminUserSummary[]>("/users/");

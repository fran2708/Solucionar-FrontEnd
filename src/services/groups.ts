import { getJSON, postJSON, putJSON, deleteJSON } from "./api";

export type ActionPublic = {
  id: number;
  name: string;
  description: string | null;
  modulo: string;
};

export type GroupPublic = {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  actions: ActionPublic[];
};

export type CreateGroupPayload = { name: string; description?: string };
export type UpdateGroupPayload = { name?: string; description?: string; active?: boolean };
export type CreateActionPayload = { name: string; description?: string; modulo: string };
export type BlockUserPayload = { motivo?: string };
export type StatusOk = { status: "ok" };

export const listGroups = () => getJSON<GroupPublic[]>("/groups/");
export const createGroup = (payload: CreateGroupPayload) => postJSON<GroupPublic>("/groups/", payload);

export const updateGroup = (groupId: number, payload: UpdateGroupPayload) => putJSON<GroupPublic>(`/groups/${groupId}`, payload);
export const deleteGroup = (groupId: number) => deleteJSON<StatusOk>(`/groups/${groupId}`);

export const listActions = () => getJSON<ActionPublic[]>("/groups/actions");
export const createAction = (payload: CreateActionPayload) => postJSON<ActionPublic>("/groups/actions", payload);

export const assignActionToGroup = (groupId: number, actionId: number) =>
  postJSON<GroupPublic>(`/groups/${groupId}/acciones/${actionId}`, {});
export const revokeActionFromGroup = (groupId: number, actionId: number) =>
  deleteJSON<GroupPublic>(`/groups/${groupId}/acciones/${actionId}`);

export const addUserToGroup = (userId: number, groupId: number) =>
  postJSON<StatusOk>(`/groups/users/${userId}/grupos/${groupId}`, {});
export const removeUserFromGroup = (userId: number, groupId: number) =>
  deleteJSON<StatusOk>(`/groups/users/${userId}/grupos/${groupId}`);

export const blockUser = (userId: number, payload: BlockUserPayload) =>
  postJSON<StatusOk>(`/groups/users/${userId}/bloquear`, payload);
export const unblockUser = (userId: number) =>
  postJSON<StatusOk>(`/groups/users/${userId}/desbloquear`, {});

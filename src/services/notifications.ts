import { getJSON, postJSON } from "./api";

export type Notification = {
  id: number;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

export const listNotifications = () => getJSON<Notification[]>("/notifications/");
export const getUnreadCount = () => getJSON<{ count: number }>("/notifications/unread-count");
export const markNotificationRead = (id: number) => postJSON<Notification>(`/notifications/${id}/read`, {});
export const markAllNotificationsRead = () => postJSON<{ status: "ok" }>("/notifications/read-all", {});

import { getJSON, putJSON, deleteJSON } from "./api";
import type { Service } from "./services";

export const FAVORITES_ACTION = "favoritos:gestionar";

export const listFavorites = () => getJSON<Service[]>("/favorites/");
export const listFavoriteIds = () => getJSON<number[]>("/favorites/ids");
export const addFavorite = (serviceId: number) => putJSON<{ service_id: number; favorite: boolean }>(`/favorites/${serviceId}`, {});
export const removeFavorite = (serviceId: number) => deleteJSON<{ service_id: number; favorite: boolean }>(`/favorites/${serviceId}`);

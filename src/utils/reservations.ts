import type { ReservationStatus } from "../services/services";

const STATUS_LABELS: Record<ReservationStatus, { label: string; chipClass: string }> = {
  pending: { label: "Pendiente", chipClass: "chip--muted" },
  confirmed: { label: "Confirmada", chipClass: "chip--success" },
  completed: { label: "Completada", chipClass: "chip--success" },
  cancelled_by_client: { label: "Cancelada por vos", chipClass: "chip--muted" },
  cancelled_by_provider: { label: "Cancelada por proveedor", chipClass: "chip--muted" },
};

export type ReservationViewer = "client" | "provider";

// The default labels are written from the client's point of view; the provider sees who cancelled from theirs.
const PROVIDER_LABELS: Partial<Record<ReservationStatus, string>> = {
  cancelled_by_client: "Cancelada por el cliente",
  cancelled_by_provider: "Cancelada por vos",
};

export function getReservationStatusMeta(status: ReservationStatus, viewer: ReservationViewer = "client") {
  const meta = STATUS_LABELS[status] ?? STATUS_LABELS.pending;
  const providerLabel = viewer === "provider" ? PROVIDER_LABELS[status] : undefined;
  return providerLabel ? { ...meta, label: providerLabel } : meta;
}

export function isReservationFinal(status: ReservationStatus) {
  return (
    status === "completed" ||
    status === "cancelled_by_client" ||
    status === "cancelled_by_provider"
  );
}

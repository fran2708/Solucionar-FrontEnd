import { getJSON } from "./api";

export type CountItem = { label: string; count: number };
export type MonthItem = { month: string; reservations: number; commission: number };

export type CategoryItem = { label: string; reservations: number; revenue: number };
export type MonthCount = { month: string; count: number };

export type ReportSummary = {
  total_users: number;
  total_services: number;
  total_reservations: number;
  total_commission: number;
  reservations_by_status: CountItem[];
  by_month: MonthItem[];
  top_services: CountItem[];
  completion_rate: number;
  cancellation_rate: number;
  payments_by_bucket: CountItem[];
  payment_conversion: number;
  top_categories: CategoryItem[];
  new_users_by_month: MonthCount[];
  new_providers_by_month: MonthCount[];
  unbooked_services_total: number;
  unbooked_services: CountItem[];
  saved_never_booked_total: number;
  saved_never_booked_by_service: CountItem[];
};

export const getReportSummary = () => getJSON<ReportSummary>("/reports/summary");

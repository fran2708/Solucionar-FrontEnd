import { getJSON } from "./api";

export type CountItem = { label: string; count: number };
export type MonthItem = { month: string; reservations: number; commission: number };

export type ReportSummary = {
  total_users: number;
  total_services: number;
  total_reservations: number;
  total_commission: number;
  reservations_by_status: CountItem[];
  by_month: MonthItem[];
  top_services: CountItem[];
};

export const getReportSummary = () => getJSON<ReportSummary>("/reports/summary");

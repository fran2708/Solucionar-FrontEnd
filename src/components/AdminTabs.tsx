import { Link } from "react-router-dom";

const TABS = [
  { to: "/admin/users", label: "Usuarios" },
  { to: "/admin/groups", label: "Grupos y acciones" },
  { to: "/admin/categories", label: "Categorías" },
  { to: "/admin/audit", label: "Auditoría" },
  { to: "/admin/reports", label: "Reportes" },
];

export default function AdminTabs({ active }: { active: string }) {
  return (
    <div className="account-tabs" style={{ marginBottom: 16 }}>
      {TABS.map((t) => (
        <Link key={t.to} className={`account-tab ${active === t.to ? "active" : ""}`} to={t.to}>{t.label}</Link>
      ))}
    </div>
  );
}

import type { UserProfile } from "../services/user";

const ROLE_LABELS: Record<string, string> = { ADMIN: "Administrador", PROVIDER: "Proveedor", USER: "Cliente" };
const ROLE_ORDER = ["ADMIN", "PROVIDER", "USER"];

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function ProfileSummary({ profile }: { profile: UserProfile }) {
  const active = (profile.groups ?? []).filter((g) => g.active).map((g) => g.name);
  const roles = ROLE_ORDER.filter((r) => active.includes(r));
  if (!roles.length) roles.push(profile.role);
  const place = [profile.city, profile.province].filter(Boolean).join(", ");
  // The name field edits this same object while typing, so the summary must survive an empty value
  const name = profile.full_name.trim() || "Sin nombre";

  return (
    <div className="card profile-summary">
      <div className="profile-summary__avatar" aria-hidden="true">{initialsOf(name)}</div>
      <div className="profile-summary__body">
        <h2 className="h2 profile-summary__name">{name}</h2>
        <p className="muted profile-summary__meta">
          {profile.email}
          {place && ` · ${place}`}
        </p>
        <div className="profile-summary__roles">
          {roles.map((r) => (
            <span key={r} className="chip chip--muted">{ROLE_LABELS[r] ?? r}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

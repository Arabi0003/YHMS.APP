import type { ReactNode } from "react";
import LogoutButton from "./LogoutButton";
import type { Staff } from "@/lib/auth";

const ROLE_LABEL = { owner: "Owner", developer: "Developer", maintenance_admin: "Maintenance administrator", auditor: "Auditor" } as const;

export default function Shell({ me, active, children }: { me: Staff; active: "overview" | "staff" | "sessions" | "account"; children: ReactNode }) {
  const nav: [string, string, string, boolean][] = [
    ["overview", "/console", "Overview", true],
    ["staff", "/console/staff", "Staff and roles", me.role === "owner"],
    ["sessions", "/console/sessions", "Sessions", true],
    ["account", "/console/account", "My account", true],
  ];
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><i /> Hifz-Maintenance</div>
        <nav aria-label="Main" style={{ marginTop: 18 }}>
          {nav.filter((n) => n[3]).map(([k, href, label]) => <a key={k} href={href} className={active === k ? "on" : ""} aria-current={active === k ? "page" : undefined}>{label}</a>)}
        </nav>
        <div className="who"><b style={{ color: "var(--ink)" }}>{me.display_name}</b><br />{ROLE_LABEL[me.role]}<LogoutButton /></div>
      </aside>
      <main>{children}</main>
    </div>
  );
}

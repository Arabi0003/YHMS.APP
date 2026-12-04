import type { ReactNode } from "react";
import LogoutButton from "./LogoutButton";
import type { Staff } from "@/lib/auth";
import { Brand, COMPANY } from "@/components/Brand";

const ROLE_LABEL = { owner: "Owner", developer: "Developer", maintenance_admin: "Maintenance administrator", auditor: "Auditor" } as const;
export type NavKey = "overview" | "hms" | "quran" | "health" | "features" | "security" | "staff" | "sessions" | "account";

export default function Shell({ me, active, children }: { me: Staff; active: NavKey; children: ReactNode }) {
  const nav: [NavKey, string, string, boolean][] = [
    ["overview", "/console", "Overview", true],
    ["hms", "/console/hms", "HMS management", true],
    ["quran", "/console/quran", "Qur'an integrity", true],
    ["health", "/console/health", "System health", true],
    ["features", "/console/features", "Features", true],
    ["security", "/console/security", "Security and audit", true],
    ["staff", "/console/staff", "Staff and roles", me.role === "owner"],
    ["sessions", "/console/sessions", "Sessions", true],
    ["account", "/console/account", "My account", true],
  ];
  return (
    <div className="shell">
      <aside className="side">
        <Brand />
        <nav aria-label="Main">
          {nav.filter((n) => n[3]).map(([k, href, label]) => <a key={k} href={href} className={active === k ? "on" : ""} aria-current={active === k ? "page" : undefined}>{label}</a>)}
        </nav>
        <div className="who"><div><b>{me.display_name}</b><br /><span className="rl">{ROLE_LABEL[me.role]}</span></div><LogoutButton /></div>
      </aside>
      <main>{children}<div className="foot">HIFZ-MAINTENANCE · © {new Date().getFullYear()} {COMPANY}</div></main>
    </div>
  );
}

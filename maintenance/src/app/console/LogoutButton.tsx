"use client";
export default function LogoutButton() {
  return <button className="ghost" style={{ marginTop: 8 }} onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/login"; }}>Sign out</button>;
}

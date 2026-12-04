import type { ReactNode } from "react";
export const COMPANY = "Yalerima Technologies Limited";

export function Brand() {
  return (<div className="brand"><img src="/logo-192.png" alt="Yalerima Hifz Management System logo" width={44} height={44} />
    <div><b>Hifz-Maintenance</b><small>Yalerima Hifz Management System</small></div></div>);
}

/** Shared frame for every pre-login screen: official logo, security promise, company attribution. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <section className="hero" aria-hidden="false">
        <img className="big" src="/logo-512.png" alt="Yalerima Hifz Management System" width={260} height={260} />
        <h2>The control centre for the Hifz ecosystem</h2>
        <p>Restricted to authorised {COMPANY} maintenance staff. Every action is verified, authorised on the server and written to an audit trail.</p>
        <ul className="points">
          <li><i>✓</i> Mandatory authenticator-app verification</li>
          <li><i>✓</i> Role-based access with step-up checks for sensitive actions</li>
          <li><i>✓</i> Separate from school accounts, with its own sessions</li>
        </ul>
      </section>
      <section className="authcol">
        <div style={{ width: "100%", maxWidth: 440 }}>
          {children}
          <p className="legal">© {new Date().getFullYear()} <b>{COMPANY}</b>. All rights reserved.</p>
        </div>
      </section>
    </div>
  );
}

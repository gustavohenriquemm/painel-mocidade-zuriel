import Dashboard, { ZurielLogo } from "./dashboard";
import LoginForm from "./login-form";
import { getCurrentAccount } from "./local-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const account = await getCurrentAccount();
  if (!account) {
    return (
      <main className="login-shell">
        <section className="login-brand">
          <ZurielLogo />
          <span className="eyebrow">Painel administrativo</span>
          <h1>Uma liderança.<br /><em>Uma só missão.</em></h1>
          <p>Gerencie membros, aniversários e a jornada de batismo em uma base segura e compartilhada.</p>
        </section>
        <section className="login-panel"><LoginForm /></section>
      </main>
    );
  }

  return <Dashboard user={{ name: account.displayName, username: account.username, role: account.accessRole }} signOutPath="/api/auth/logout" />;
}

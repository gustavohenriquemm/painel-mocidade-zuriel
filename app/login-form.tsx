"use client";

import { FormEvent, useState } from "react";
import { LockKeyhole, LogIn, UserRound } from "lucide-react";

export default function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível entrar.");
      window.location.href = "/";
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-card">
      <span className="login-icon"><LockKeyhole size={25} /></span>
      <span className="eyebrow">Acesso da liderança</span>
      <h2>Bem-vindo de volta</h2>
      <p>Entre com o usuário e a senha fornecidos pelo administrador.</p>
      <form onSubmit={submit}>
        <label>Usuário<div><UserRound size={17} /><input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="seu.usuario" required /></div></label>
        <label>Senha<div><LockKeyhole size={17} /><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" required /></div></label>
        {error && <div className="login-error">{error}</div>}
        <button className="primary-button login-submit" disabled={loading}>{loading ? "Entrando..." : <><LogIn size={17} /> Entrar no painel</>}</button>
      </form>
      <small>Acesso exclusivo para líderes e regentes autorizados.</small>
    </div>
  );
}

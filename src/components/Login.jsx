import { useState } from "react";
import { signIn } from "../lib/auth";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await signIn(email, password);
    } catch (err) {
      if (err?.code === "invalid_credentials") {
        setError("Fel e-post eller lösenord");
        setPassword("");
      } else {
        setError("Kunde inte logga in. Kontrollera anslutningen och försök igen.");
      }
      setSubmitting(false);
      return;
    }
    onLogin();
  }

  return (
    <div className="login-screen">
      <h1 className="login-title">Styrkekollen</h1>
      <form className="login-form" onSubmit={submit}>
        <input
          className="login-input"
          type="email"
          autoComplete="username"
          aria-label="E-post"
          placeholder="E-post"
          value={email}
          required
          autoFocus
          onChange={(e) => { setEmail(e.target.value); setError(""); }}
        />
        <input
          className="login-input"
          type="password"
          autoComplete="current-password"
          aria-label="Lösenord"
          placeholder="Lösenord"
          value={password}
          required
          onChange={(e) => { setPassword(e.target.value); setError(""); }}
        />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" className="login-btn" disabled={submitting}>
          {submitting ? "Loggar in..." : "Logga in"}
        </button>
      </form>
    </div>
  );
}

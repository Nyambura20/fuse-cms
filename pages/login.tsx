import Head from "next/head";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/router";

export default function Login() {
  const router = useRouter(); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message || "Sign in failed.");
      await router.push("/");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not sign in."); }
    finally { setBusy(false); }
  }
  return <><Head><title>Sign in · Fuse Radio CMS</title><meta name="robots" content="noindex,nofollow" /></Head><main className="login-page"><div className="login-orbit"/><section className="login-card"><Image src="/images/logo-full-white.png" alt="Fuse Radio" width={190} height={48} priority className="login-logo"/><p className="kicker">Content desk</p><h1>Back on air.</h1><p className="muted">Sign in to manage the station’s shows, services and sponsorships.</p><form onSubmit={submit}><label>Email address<input name="email" type="email" autoComplete="username" required placeholder="you@fuseradio.co.ke" /></label><label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Your password" /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form><p className="login-foot">Your frequency. Your stories.</p></section><span className="login-side-note">HOME OF AFRICAN HITS</span></main></>;
}

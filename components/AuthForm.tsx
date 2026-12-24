"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "forgot" | "update" }) {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { if (location.search.includes("error=link")) setMessage("That link is invalid or has expired. Request a new one."); }, []);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setMessage("");
    const data = new FormData(e.currentTarget), email = String(data.get("email")).trim(), password = String(data.get("password"));
    try {
      const auth = supabase().auth, callback = location.origin + "/auth/callback";
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: callback + "?next=/update-password" });
        if (error) throw error;
        setMessage("If that email has an account, a reset link is on its way.");
      } else if (mode === "update") {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        location.assign("/");
      } else {
        const { data: result, error } = signup ? await auth.signUp({ email, password, options: { emailRedirectTo: callback } }) : await auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (result.session) location.assign("/"); else setMessage("Check your email to confirm your account.");
      }
    } catch (err) { setMessage(err instanceof Error ? err.message : "Something went wrong. Try again."); }
    setBusy(false);
  };
  const action = mode === "forgot" ? "Send reset link" : mode === "update" ? "Save new password" : signup ? "Create account" : "Log in";
  return <main className="auth"><h1>{mode === "login" ? "2027" : action}</h1>
    <form onSubmit={submit}>
      {mode !== "update" && <input name="email" type="email" required autoComplete="email" aria-label="Email" placeholder="Email" />}
      {mode !== "forgot" && <input name="password" type="password" required minLength={signup || mode === "update" ? 8 : undefined} autoComplete={signup || mode === "update" ? "new-password" : "current-password"} aria-label="Password" placeholder="Password" />}
      <button disabled={busy}>{busy ? "Please wait…" : action}</button>
    </form>
    <p role="status">{message}</p>
    {mode === "login" && <><button onClick={() => setSignup(!signup)}>{signup ? "I already have an account" : "Create a new account"}</button> <Link href="/forgot-password">Forgot password?</Link></>}
    {mode === "forgot" && <Link href="/login">Back to log in</Link>}
  </main>;
}

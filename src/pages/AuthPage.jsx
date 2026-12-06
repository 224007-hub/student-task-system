import { useState } from "react";
import { supabase, IS_CONFIGURED } from "../supabaseClient";
import { friendlyError } from "../utils/errors";
import { Logo } from "../components/Icons";

/** Login + Register screen (Supabase Auth, email/password). */
export default function AuthPage() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  function switchMode(next) {
    setMode(next);
    setError("");
    setInfo("");
    setPassword("");
    setConfirm("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    // client-side validation (the server validates again)
    if (isRegister) {
      if (!name.trim()) return setError("Please enter your name.");
      if (name.trim().length > 50) return setError("Name must be 50 characters or less.");
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
    }

    setBusy(true);
    try {
      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          // "Confirm email" is ON in Supabase Auth settings
          setMode("login");
          setPassword("");
          setConfirm("");
          setInfo("Account created! Check your email to confirm it, then log in.");
          return;
        }
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginError) throw loginError;
      }
      // AuthProvider's onAuthStateChange switches to the dashboard automatically.
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Logo size={56} />
        <h1>Student Task System</h1>
        <p>Plan your assignments, never miss a due date.</p>
      </div>

      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={!isRegister ? "active" : ""}
            onClick={() => switchMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={isRegister ? "active" : ""}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>

        {isRegister && (
          <label>
            Full name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              maxLength={50}
              required
            />
          </label>
        )}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@student.upm.edu.my"
            autoComplete="email"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
        </label>

        {isRegister && (
          <label>
            Confirm password
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
        )}

        {!IS_CONFIGURED && (
          <p className="alert error" role="alert">
            Supabase is not configured. Copy <code>.env.example</code> to <code>.env.local</code>, fill in
            your project URL and publishable key, then restart <code>npm run dev</code>.
          </p>
        )}
        {error && <p className="alert error" role="alert">{error}</p>}
        {info && <p className="alert success" role="status">{info}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Register" : "Login"}
        </button>

        <p className="auth-switch">
          {isRegister ? "Already have an account? " : "New here? "}
          <button
            type="button"
            className="link"
            onClick={() => switchMode(isRegister ? "login" : "register")}
          >
            {isRegister ? "Login" : "Create an account"}
          </button>
        </p>
      </form>
    </div>
  );
}

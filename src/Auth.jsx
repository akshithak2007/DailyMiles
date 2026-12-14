
import { useState } from "react";

import {
  Route,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft
} from "lucide-react";

import {
  loginUser,
  registerUser,
  requestPasswordReset,
  resetUserPassword
} from "./api";

import "./Auth.css";

function Auth({ onLogin }) {
  const initialToken = new URLSearchParams(
    window.location.search
  ).get("reset_token");

  const [mode, setMode] = useState(
    initialToken ? "reset" : "login"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isRegister = mode === "register";

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessages();

    // FORGOT PASSWORD
    if (mode === "forgot") {
      if (!email.trim()) {
        setError("Please enter your email address.");
        return;
      }

      setLoading(true);

      try {
        await requestPasswordReset(
          email.trim().toLowerCase()
        );

        setSuccess(
          "A password reset link will be sent to your registered email address."
        );
      } catch (err) {
        setError(err.message || "Unable to process your request.");
      } finally {
        setLoading(false);
      }

      return;
    }

    // RESET PASSWORD
    if (mode === "reset") {
      if (!password || !confirmPassword) {
        setError("Please fill in both password fields.");
        return;
      }

      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (password.length > 128) {
        setError("Password is too long.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (!initialToken) {
        setError("Your password reset link is invalid or incomplete.");
        return;
      }

      setLoading(true);

      try {
        const result = await resetUserPassword({
          token: initialToken,
          password
        });

        setSuccess(
          result.message || "Your password has been reset successfully."
        );

        setPassword("");
        setConfirmPassword("");

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );

        setTimeout(() => {
          setMode("login");
          setSuccess("");
        }, 2500);

      } catch (err) {
        setError(err.message || "Unable to reset your password.");
      } finally {
        setLoading(false);
      }

      return;
    }

    // LOGIN AND REGISTRATION
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (isRegister) {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }

      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      let result;

      if (isRegister) {
        result = await registerUser({
          name: name.trim(),
          email: email.trim(),
          password
        });
      } else {
        result = await loginUser({
          email: email.trim(),
          password
        });
      }

      onLogin(result.user);

    } catch (err) {
      setError(err.message || "Unable to continue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    clearMessages();

    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  const heading = {
    login: "Welcome back",
    register: "Create your account",
    forgot: "Forgot your password?",
    reset: "Create a new password"
  };

  const description = {
    login: "Sign in to continue tracking your journeys.",
    register: "Start keeping track of your everyday journeys.",
    forgot: "Enter your registered email address to request a password reset.",
    reset: "Choose a new password for your DailyMiles account."
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one"></div>
      <div className="auth-decoration auth-decoration-two"></div>

      <div className="auth-card">

        {/* BRAND */}
        <div className="auth-brand">
          <div className="auth-logo">
            <Route size={27} />
          </div>

          <h1>DailyMiles</h1>
        </div>

        {/* HEADING */}
        <div className="auth-heading">
          <h2>{heading[mode]}</h2>
          <p>{description[mode]}</p>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="auth-form">

          {/* NAME */}
          {isRegister && (
            <div className="auth-field">
              <label htmlFor="auth-name">Full name</label>

              <input
                id="auth-name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoComplete="name"
                required
              />
            </div>
          )}

          {/* EMAIL */}
          {mode !== "reset" && (
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>

              <input
                id="auth-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={254}
                required
              />
            </div>
          )}

          {/* PASSWORD */}
          {(mode === "login" || mode === "register" || mode === "reset") && (
            <div className="auth-field">
              <label htmlFor="auth-password">
                {mode === "reset" ? "New password" : "Password"}
              </label>

              <div className="auth-password-wrapper">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    mode === "reset"
                      ? "Enter your new password"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={
                    mode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  minLength={8}
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>
          )}

          {/* CONFIRM PASSWORD */}
          {(isRegister || mode === "reset") && (
            <div className="auth-field">
              <label htmlFor="auth-confirm-password">
                Confirm {mode === "reset" ? "new " : ""}password
              </label>

              <div className="auth-password-wrapper">
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmation"
                      : "Show confirmation"
                  }
                >
                  {showConfirmPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="auth-success" role="status">
              {success}
            </div>
          )}

          {/* FORGOT PASSWORD LINK */}
          {mode === "login" && (
            <div className="auth-forgot-password">
              <button
                type="button"
                onClick={() => switchMode("forgot")}
              >
                Forgot password?
              </button>
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "register"
                ? "Create Account"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "reset"
                    ? "Reset Password"
                    : "Sign In"}

            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* BACK / SWITCH */}
        {mode === "forgot" || mode === "reset" ? (
          <div className="auth-switch">
            <button
              type="button"
              onClick={() => switchMode("login")}
            >
              <ArrowLeft size={15} />
              Back to Sign In
            </button>
          </div>
        ) : (
          <div className="auth-switch">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() =>
                switchMode(isRegister ? "login" : "register")
              }
            >
              {isRegister ? "Sign In" : "Create Account"}
            </button>
          </div>
        )}

        <div className="auth-footer">
          Your journeys, organised in one place.
        </div>

      </div>
    </div>
  );
}

export default Auth;

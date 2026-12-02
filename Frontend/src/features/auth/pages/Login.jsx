import { useState } from "react";
import "../auth.form.scss";
import { useNavigate, Link, Navigate, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth";

const Login = () => {
    const { user, loading, handleLogin } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const loggedOutNotice = location.state?.loggedOut;
    const passwordResetNotice = location.state?.passwordReset;
    const authRequiredNotice = location.state?.authRequired;

    if (!loading && user) {
        return <Navigate to="/" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        const result = await handleLogin({ email, password });
        setSubmitting(false);

        if (result.success) {
            navigate("/");
        } else {
            setError(result.message || "Invalid email or password");
        }
    };

    if (loading) {
        return (
            <div className="session-loader" role="status" aria-live="polite">
                <div className="spinner" />
                <p>Loading PrepAI...</p>
            </div>
        );
    }

    return (
        <main className="auth-page">
            <div className="auth-shell">
                <Link to="/" className="auth-brand" style={{ textDecoration: "none" }}>
                    <div className="brand-mark" aria-hidden="true">AI</div>
                    <span className="brand-name">PrepAI</span>
                </Link>

                <div className="form-container">
                    <div className="auth-header">
                        <h1>Welcome back</h1>
                        <p className="auth-subtitle">Sign in to access your AI interview prep reports</p>
                    </div>

                    {authRequiredNotice && !error && (
                        <div className="auth-alert info" role="status">
                            Please sign in to generate your interview report.
                        </div>
                    )}

                    {passwordResetNotice && !authRequiredNotice && !error && (
                        <div className="auth-alert info" role="status">
                            Password updated! Sign in with your new password.
                        </div>
                    )}

                    {loggedOutNotice && !passwordResetNotice && !authRequiredNotice && !error && (
                        <div className="auth-alert info" role="status">
                            You have been signed out safely.
                        </div>
                    )}

                    {error && (
                        <div className="auth-alert error" role="alert">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label htmlFor="email">Email address</label>
                            <div className="input-wrapper">
                                <input
                                    onChange={(e) => setEmail(e.target.value)}
                                    value={email}
                                    type="email"
                                    name="email"
                                    id="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <div className="label-with-link">
                                <label htmlFor="password">Password</label>
                                <Link to="/forgot-password" className="forgot-link">
                                    Forgot password?
                                </Link>
                            </div>
                            <div className="input-wrapper has-toggle">
                                <input
                                    onChange={(e) => setPassword(e.target.value)}
                                    value={password}
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    id="password"
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        <button className="btn" type="submit" disabled={submitting}>
                            {submitting ? "Signing in..." : "Sign in"}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Don&apos;t have an account? <Link to="/register">Create one</Link>
                    </p>
                </div>
            </div>
        </main>
    );
};

export default Login;

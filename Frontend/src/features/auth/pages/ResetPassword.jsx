import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { resetPassword } from "../services/auth.api";
import { useAuth } from "../hooks/useAuth";
import "../auth.form.scss";

const ResetPassword = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const { user, loading } = useAuth();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    if (!loading && user) {
        return <Navigate to="/" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            await resetPassword({ token, password, confirmPassword });
            navigate("/login", { replace: true, state: { passwordReset: true } });
        } catch (err) {
            const message =
                err?.response?.data?.message ||
                err.message ||
                "Reset link is invalid or expired. Please request a new one.";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <div className="auth-shell">
                <div className="auth-brand">
                    <div className="brand-mark" aria-hidden="true">AI</div>
                    <span className="brand-name">PrepAI</span>
                </div>

                <div className="form-container">
                    <div className="auth-header">
                        <h1>Set new password</h1>
                        <p className="auth-subtitle">Choose a strong password (minimum 6 characters)</p>
                    </div>

                    {error && (
                        <div className="auth-alert error" role="alert">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label htmlFor="new-password">New password</label>
                            <div className="input-wrapper has-toggle">
                                <input
                                    id="new-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="new-password"
                                    placeholder="Enter new password"
                                    minLength={6}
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

                        <div className="input-group">
                            <label htmlFor="confirm-password">Confirm password</label>
                            <div className="input-wrapper has-toggle">
                                <input
                                    id="confirm-password"
                                    type={showConfirm ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    autoComplete="new-password"
                                    placeholder="Re-enter new password"
                                    minLength={6}
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password"
                                    onClick={() => setShowConfirm((prev) => !prev)}
                                    aria-label={showConfirm ? "Hide password" : "Show password"}
                                >
                                    {showConfirm ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        <button className="btn" type="submit" disabled={submitting}>
                            {submitting ? "Updating password..." : "Reset password"}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Need a new link? <Link to="/forgot-password">Request reset</Link> &bull;{" "}
                        <Link to="/login">Sign in</Link>
                    </p>
                </div>
            </div>
        </main>
    );
};

export default ResetPassword;

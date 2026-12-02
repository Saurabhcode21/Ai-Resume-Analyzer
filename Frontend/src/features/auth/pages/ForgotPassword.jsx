import { useState } from "react";
import { Link, Navigate } from "react-router";
import { forgotPassword } from "../services/auth.api";
import { useAuth } from "../hooks/useAuth";
import "../auth.form.scss";

const ForgotPassword = () => {
    const { user, loading } = useAuth();
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [resetPath, setResetPath] = useState("");

    if (!loading && user) {
        return <Navigate to="/" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");
        setResetPath("");

        if (!email.trim()) {
            setError("Please enter your registered email address.");
            return;
        }

        setSubmitting(true);
        try {
            const data = await forgotPassword({ email });
            setSuccessMsg(
                data?.message ||
                    "If an account exists with this email, password reset instructions have been sent."
            );
            if (data?.resetPath) {
                setResetPath(data.resetPath);
            }
        } catch (err) {
            const message =
                err?.response?.data?.message || err.message || "Unable to process password reset request.";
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
                        <h1>Forgot password?</h1>
                        <p className="auth-subtitle">
                            Enter your account email to receive a 15-minute reset link
                        </p>
                    </div>

                    {error && (
                        <div className="auth-alert error" role="alert">
                            {error}
                        </div>
                    )}

                    {successMsg && (
                        <div className="auth-alert info" role="status">
                            {successMsg}
                        </div>
                    )}

                    {resetPath && (
                        <div className="reset-preview-box">
                            <p>
                                Email delivery is not configured on this server yet. Use the direct link below
                                to reset your password:
                            </p>
                            <Link to={resetPath} className="reset-cta">
                                Continue to Reset Password &rarr;
                            </Link>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <label htmlFor="reset-email">Email address</label>
                            <div className="input-wrapper">
                                <input
                                    id="reset-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>
                        </div>

                        <button className="btn" type="submit" disabled={submitting}>
                            {submitting ? "Generating reset link..." : "Send reset link"}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Remembered your password? <Link to="/login">Back to sign in</Link>
                    </p>
                </div>
            </div>
        </main>
    );
};

export default ForgotPassword;

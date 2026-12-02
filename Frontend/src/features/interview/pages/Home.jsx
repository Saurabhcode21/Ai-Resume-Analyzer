import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth";
import { useInterview } from "../hooks/useInterview";
import LogoutModal from "../components/LogoutModal";
import ReportOutput from "../components/ReportOutput";
import "../home.scss";

const DRAFT_STORAGE_KEY = "prepai_draft";

function readDraft() {
    try {
        const saved = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (!saved) return { jobDescription: "", selfDescription: "" };
        const parsed = JSON.parse(saved);
        return {
            jobDescription: parsed?.jobDescription || "",
            selfDescription: parsed?.selfDescription || ""
        };
    } catch {
        return { jobDescription: "", selfDescription: "" };
    }
}

const MAX_FILE_BYTES = 3 * 1024 * 1024;

function formatFileSize(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatReportDate(dateStr) {
    if (!dateStr) return "Saved report";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "Saved report";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const Home = () => {
    const navigate = useNavigate();
    const { user, loading: authLoading, handlelogout } = useAuth();
    const { loading, report, reports, setReport, clearReport, generateReport, getReports } = useInterview();

    const [jobDescription, setJobDescription] = useState(() => readDraft().jobDescription);
    const [selfDescription, setSelfDescription] = useState(() => readDraft().selfDescription);
    const [resumeFile, setResumeFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState("");
    const [showHistory, setShowHistory] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const fileInputRef = useRef(null);

    useEffect(() => {
        if (user) {
            sessionStorage.removeItem(DRAFT_STORAGE_KEY);
            getReports();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const validateAndSetFile = (file) => {
        if (!file) {
            setResumeFile(null);
            return;
        }
        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            setError("Please upload a valid PDF file (.pdf).");
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            setError("Resume PDF must be 3 MB or smaller.");
            return;
        }
        setError("");
        setResumeFile(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0];
        if (droppedFile) {
            validateAndSetFile(droppedFile);
        }
    };

    const handleClearFile = () => {
        setResumeFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user) {
            if (jobDescription.trim() || selfDescription.trim()) {
                sessionStorage.setItem(
                    DRAFT_STORAGE_KEY,
                    JSON.stringify({ jobDescription, selfDescription })
                );
            }
            navigate("/login", {
                state: { from: "/", authRequired: true }
            });
            return;
        }

        if (!jobDescription.trim()) {
            setError("Please provide a job description.");
            return;
        }

        setError("");
        const result = await generateReport({
            jobDescription,
            selfDescription,
            resumeFile
        });

        if (result.success) {
            sessionStorage.removeItem(DRAFT_STORAGE_KEY);
            setShowHistory(false);
        } else {
            setError(result.message || "Failed to generate interview report. Please try again.");
        }
    };

    const handleConfirmLogout = async () => {
        setIsLoggingOut(true);
        await handlelogout();
        clearReport();
        setShowHistory(false);
        setIsLoggingOut(false);
        setShowLogoutModal(false);
        navigate("/login", { replace: true, state: { loggedOut: true } });
    };

    const handleSelectSavedReport = (savedReport) => {
        setError("");
        setReport(savedReport);
        setShowHistory(false);
    };

    const userInitial = (user?.username?.[0] || "C").toUpperCase();

    return (
        <div className="workspace-shell">
            <header className="top-navbar">
                <div className="nav-inner">
                    <button
                        type="button"
                        className="brand-link"
                        onClick={() => {
                            clearReport();
                            setShowHistory(false);
                        }}
                    >
                        <span className="brand-mark" aria-hidden="true">AI</span>
                        <span className="brand-text">
                            <strong>PrepAI</strong>
                            <small>Interview Coach</small>
                        </span>
                    </button>

                    <div className="nav-actions">
                        {user ? (
                            <>
                                <button
                                    type="button"
                                    className={`history-toggle ${showHistory ? "active" : ""}`}
                                    onClick={() => setShowHistory((prev) => !prev)}
                                >
                                    Past Reports
                                    <span className="count-pill">{reports?.length || 0}</span>
                                </button>

                                <div className="user-chip" title={user?.email || user?.username}>
                                    <span className="avatar">{userInitial}</span>
                                    <div className="user-meta">
                                        <span className="username">{user?.username || "Candidate"}</span>
                                        {user?.email && <span className="email">{user.email}</span>}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowLogoutModal(true)}
                                    className="logout-btn"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            !authLoading && (
                                <>
                                    <Link to="/login" className="nav-signin-btn">
                                        Sign in
                                    </Link>
                                    <Link to="/register" className="nav-signup-btn">
                                        Create account
                                    </Link>
                                </>
                            )
                        )}
                    </div>
                </div>
            </header>

            <main className="home-container">
                {user && showHistory && (
                    <section className="history-panel" aria-label="Past Interview Reports">
                        <div className="history-header">
                            <div>
                                <h3>Saved Interview Reports</h3>
                                <p>Reopen any previously generated preparation report</p>
                            </div>
                            <button
                                type="button"
                                className="close-history"
                                onClick={() => setShowHistory(false)}
                            >
                                Close
                            </button>
                        </div>

                        {!reports?.length ? (
                            <div className="history-empty">
                                No saved reports yet. Generate your first report below!
                            </div>
                        ) : (
                            <div className="history-grid">
                                {reports.map((item, idx) => (
                                    <button
                                        key={item._id || idx}
                                        type="button"
                                        className={`history-card ${report?._id === item._id ? "selected" : ""}`}
                                        onClick={() => handleSelectSavedReport(item)}
                                    >
                                        <div className="history-card-top">
                                            <span className="history-date">{formatReportDate(item.createdAt)}</span>
                                            {typeof item.matchScore === "number" && (
                                                <span className="history-score">{item.matchScore}% Match</span>
                                            )}
                                        </div>
                                        <p className="history-jd">
                                            {item.jobDescription?.length > 105
                                                ? `${item.jobDescription.slice(0, 105)}...`
                                                : item.jobDescription || "Interview Report"}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {!(user && report) ? (
                    <>
                        <section className="welcome-hero">
                            <span className="hero-badge">Powered by Google Gemini AI</span>
                            <h1>Turn any job description into a tailored interview game plan</h1>
                            <p>
                                Paste the role requirements, upload your PDF resume, and receive an instant match
                                score, prioritized skill gaps, targeted Q&amp;A, and a day-by-day study roadmap.
                            </p>
                            <div className="steps-strip">
                                <span>1. Add Job Description</span>
                                <span>2. Attach PDF Resume</span>
                                <span>3. Practice &amp; Prepare</span>
                            </div>
                        </section>

                        <section className="form-section">
                            <div className="section-heading">
                                <h2>Create Preparation Report</h2>
                                <p>Fields marked with * are required to generate your report.</p>
                            </div>

                            {error && (
                                <div className="error-banner" role="alert">
                                    <span>{error}</span>
                                    <button
                                        type="button"
                                        className="dismiss-error"
                                        onClick={() => setError("")}
                                        aria-label="Dismiss error"
                                    >
                                        &times;
                                    </button>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} noValidate>
                                <div className="form-grid">
                                    <div className="input-group">
                                        <div className="label-row">
                                            <label htmlFor="jobdescription">Job Description *</label>
                                            <span className="char-count">{jobDescription.length} chars</span>
                                        </div>
                                        <textarea
                                            name="jobdescription"
                                            id="jobdescription"
                                            placeholder="Paste the target role responsibilities, required stack, and qualifications..."
                                            value={jobDescription}
                                            onChange={(e) => setJobDescription(e.target.value)}
                                            disabled={loading}
                                            required
                                        />
                                    </div>

                                    <div className="input-group">
                                        <div className="label-row">
                                            <label htmlFor="resume">Resume (PDF, up to 3 MB)</label>
                                            <span className="char-count">Optional</span>
                                        </div>

                                        <div
                                            className={`dropzone ${isDragging ? "dragging" : ""} ${resumeFile ? "has-file" : ""}`}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setIsDragging(true);
                                            }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={handleDrop}
                                            onClick={() => !loading && fileInputRef.current?.click()}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if ((e.key === "Enter" || e.key === " ") && !loading) {
                                                    e.preventDefault();
                                                    fileInputRef.current?.click();
                                                }
                                            }}
                                        >
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                name="resume"
                                                id="resume"
                                                accept=".pdf,application/pdf"
                                                onChange={(e) => validateAndSetFile(e.target.files?.[0] || null)}
                                                disabled={loading}
                                                hidden
                                            />

                                            {!resumeFile ? (
                                                <div className="dropzone-empty">
                                                    <div className="upload-badge">PDF</div>
                                                    <strong>Click to upload or drag &amp; drop</strong>
                                                    <span>Parsed securely in memory (max 3 MB)</span>
                                                </div>
                                            ) : (
                                                <div
                                                    className="file-selected"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="file-info">
                                                        <span className="file-badge">PDF</span>
                                                        <div>
                                                            <strong>{resumeFile.name}</strong>
                                                            <span>{formatFileSize(resumeFile.size)}</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="remove-file-btn"
                                                        onClick={handleClearFile}
                                                        disabled={loading}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="input-group">
                                    <div className="label-row">
                                        <label htmlFor="selfdescription">Self Description / Focus Areas</label>
                                        <span className="char-count">Optional</span>
                                    </div>
                                    <textarea
                                        name="selfdescription"
                                        id="selfdescription"
                                        className="compact-textarea"
                                        placeholder="Share your years of experience, key projects, or topics you want extra focus on (e.g., system design, React performance)..."
                                        value={selfDescription}
                                        onChange={(e) => setSelfDescription(e.target.value)}
                                        disabled={loading}
                                    />
                                </div>

                                {loading && (
                                    <div className="ai-progress-card" role="status" aria-live="polite">
                                        <div className="mini-spinner" />
                                        <div>
                                            <strong>Generating your personalized interview report...</strong>
                                            <p>
                                                Extracting resume context, scoring JD alignment, and building
                                                tailored questions &amp; study plan.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <button type="submit" className="generate-btn" disabled={loading}>
                                    {loading ? "Analyzing with AI..." : "Generate Interview Report"}
                                </button>
                            </form>
                        </section>
                    </>
                ) : (
                    <ReportOutput report={report} onNewAnalysis={clearReport} />
                )}
            </main>

            <LogoutModal
                isOpen={showLogoutModal}
                onCancel={() => setShowLogoutModal(false)}
                onConfirm={handleConfirmLogout}
                isLoggingOut={isLoggingOut}
            />
        </div>
    );
};

export default Home;

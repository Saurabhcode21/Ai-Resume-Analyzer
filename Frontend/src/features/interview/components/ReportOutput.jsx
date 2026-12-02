import { useState } from "react";

const TABS = [
    { id: "all", label: "All Sections" },
    { id: "skills", label: "Skill Gaps" },
    { id: "technical", label: "Technical Q&A" },
    { id: "behavioral", label: "Behavioral Q&A" },
    { id: "plan", label: "Study Plan" }
];

function getScoreTier(score) {
    if (score >= 75) return { label: "Strong Fit", className: "high-score" };
    if (score >= 50) return { label: "Moderate Fit", className: "mid-score" };
    return { label: "Needs Focus", className: "low-score" };
}

const QuestionSection = ({ title, subtitle, questions, answerLabel }) => {
    const [practiceMode, setPracticeMode] = useState(false);
    const [revealedMap, setRevealedMap] = useState({});

    if (!questions?.length) return null;

    const toggleReveal = (index) => {
        setRevealedMap((prev) => ({ ...prev, [index]: !prev[index] }));
    };

    const handleTogglePractice = () => {
        setPracticeMode((prev) => !prev);
        setRevealedMap({});
    };

    return (
        <div className="report-block">
            <div className="block-header">
                <div>
                    <h3>{title}</h3>
                    <p className="block-subtitle">{subtitle}</p>
                </div>
                <button
                    type="button"
                    className={`practice-toggle ${practiceMode ? "active" : ""}`}
                    onClick={handleTogglePractice}
                >
                    {practiceMode ? "Practice Mode: On (Show All)" : "Practice Mode (Hide Answers)"}
                </button>
            </div>

            <div className="cards-list">
                {questions.map((q, index) => {
                    const showAnswer = !practiceMode || Boolean(revealedMap[index]);
                    return (
                        <article key={index} className="q-card">
                            <div className="q-card-top">
                                <span className="q-number">Q{index + 1}</span>
                                <h4 className="q-title">{q.question}</h4>
                            </div>

                            <div className="q-intention">
                                <span className="pill-label">Interviewer Intention</span>
                                <p>{q.intention}</p>
                            </div>

                            {showAnswer ? (
                                <div className="q-answer">
                                    <span className="pill-label answer">{answerLabel}</span>
                                    <p>{q.answer}</p>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    className="reveal-btn"
                                    onClick={() => toggleReveal(index)}
                                >
                                    Reveal Recommended Answer
                                </button>
                            )}
                        </article>
                    );
                })}
            </div>
        </div>
    );
};

const ReportOutput = ({ report, onNewAnalysis }) => {
    const [activeTab, setActiveTab] = useState("all");
    const [completedTasks, setCompletedTasks] = useState({});

    if (!report) return null;

    const score = typeof report.matchScore === "number" ? Math.max(0, Math.min(100, report.matchScore)) : null;
    const tier = score !== null ? getScoreTier(score) : null;
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = score !== null ? circumference - (score / 100) * circumference : circumference;

    const skillGapsCount = report.skillGaps?.length || 0;
    const techCount = report.technicalQuestions?.length || 0;
    const behCount = report.behavioralQuestions?.length || 0;
    const planDaysCount = report.preparationPlan?.length || 0;

    const totalTasks = (report.preparationPlan || []).reduce(
        (acc, day) => acc + (Array.isArray(day.tasks) ? day.tasks.length : 1),
        0
    );
    const doneTasksCount = Object.values(completedTasks).filter(Boolean).length;

    const toggleTask = (key) => {
        setCompletedTasks((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const showSection = (id) => activeTab === "all" || activeTab === id;

    return (
        <section className="report-section" aria-label="Interview Preparation Report">
            <div className="report-topbar">
                <button type="button" className="back-btn" onClick={onNewAnalysis}>
                    &larr; New Preparation
                </button>
                <div className="report-actions">
                    <button type="button" className="action-btn" onClick={() => window.print()}>
                        Print / Save PDF
                    </button>
                </div>
            </div>

            <div className="report-hero">
                <div className="hero-copy">
                    <span className="eyebrow">AI Readiness Report</span>
                    <h2>Your Interview Preparation Plan</h2>
                    {report.jobDescription && (
                        <p className="jd-preview">
                            <strong>Target Role:</strong>{" "}
                            {report.jobDescription.length > 160
                                ? `${report.jobDescription.slice(0, 160)}...`
                                : report.jobDescription}
                        </p>
                    )}

                    <div className="kpi-strip">
                        <div className="kpi-chip">
                            <span className="kpi-val">{skillGapsCount}</span>
                            <span className="kpi-lbl">Skill Gaps</span>
                        </div>
                        <div className="kpi-chip">
                            <span className="kpi-val">{techCount}</span>
                            <span className="kpi-lbl">Technical Qs</span>
                        </div>
                        <div className="kpi-chip">
                            <span className="kpi-val">{behCount}</span>
                            <span className="kpi-lbl">Behavioral Qs</span>
                        </div>
                        <div className="kpi-chip">
                            <span className="kpi-val">{planDaysCount}</span>
                            <span className="kpi-lbl">Prep Days</span>
                        </div>
                    </div>
                </div>

                {score !== null && (
                    <div className={`score-card ${tier.className}`}>
                        <div className="score-ring">
                            <svg viewBox="0 0 100 100" aria-hidden="true">
                                <circle className="ring-bg" cx="50" cy="50" r={radius} />
                                <circle
                                    className="ring-fg"
                                    cx="50"
                                    cy="50"
                                    r={radius}
                                    strokeDasharray={circumference}
                                    strokeDashoffset={dashOffset}
                                />
                            </svg>
                            <div className="score-center">
                                <span className="score-num">{score}%</span>
                                <span className="score-sub">Match</span>
                            </div>
                        </div>
                        <span className="score-tier">{tier.label}</span>
                    </div>
                )}
            </div>

            <div className="output-tabs" role="tablist" aria-label="Report Sections">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {showSection("skills") && skillGapsCount > 0 && (
                <div className="report-block">
                    <div className="block-header">
                        <div>
                            <h3>Skill Gaps & Focus Areas</h3>
                            <p className="block-subtitle">
                                Prioritized competencies to strengthen before your interview
                            </p>
                        </div>
                    </div>
                    <div className="skills-grid">
                        {report.skillGaps.map((item, index) => (
                            <div key={index} className={`skill-item ${item.severity || "medium"}`}>
                                <span className="skill-name">{item.skill}</span>
                                <span className={`severity-tag ${item.severity || "medium"}`}>
                                    {item.severity || "medium"}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {showSection("technical") && (
                <QuestionSection
                    title="Technical Questions"
                    subtitle="Role-specific technical prompts with interviewer intent and model approach"
                    questions={report.technicalQuestions}
                    answerLabel="Recommended Answer / Approach"
                />
            )}

            {showSection("behavioral") && (
                <QuestionSection
                    title="Behavioral Questions"
                    subtitle="Situational and collaboration questions tailored to the target role"
                    questions={report.behavioralQuestions}
                    answerLabel="Recommended Approach"
                />
            )}

            {showSection("plan") && planDaysCount > 0 && (
                <div className="report-block">
                    <div className="block-header">
                        <div>
                            <h3>Day-Wise Preparation Plan</h3>
                            <p className="block-subtitle">
                                Check off tasks as you prepare ({doneTasksCount} of {totalTasks} completed)
                            </p>
                        </div>
                    </div>
                    <div className="plan-list">
                        {report.preparationPlan.map((plan, index) => {
                            const tasks = Array.isArray(plan.tasks) ? plan.tasks : [plan.tasks];
                            return (
                                <div key={index} className="plan-day">
                                    <div className="day-badge">Day {plan.day}</div>
                                    <div className="day-content">
                                        <div className="day-header">{plan.focus}</div>
                                        <ul className="task-checklist">
                                            {tasks.map((task, tIndex) => {
                                                const key = `${index}-${tIndex}`;
                                                const checked = Boolean(completedTasks[key]);
                                                return (
                                                    <li key={key} className={checked ? "completed" : ""}>
                                                        <label>
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleTask(key)}
                                                            />
                                                            <span>{task}</span>
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
};

export default ReportOutput;

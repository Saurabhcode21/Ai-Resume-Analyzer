const LogoutModal = ({ isOpen, onCancel, onConfirm, isLoggingOut }) => {
    if (!isOpen) return null;

    return (
        <div className="modal-backdrop" role="presentation" onClick={onCancel}>
            <div
                className="modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="logout-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-icon" aria-hidden="true">
                    !
                </div>
                <h3 id="logout-modal-title">Sign out of PrepAI?</h3>
                <p>
                    Your generated interview reports stay safely saved in your account for when you return.
                </p>
                <div className="modal-actions">
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={onCancel}
                        disabled={isLoggingOut}
                    >
                        Stay signed in
                    </button>
                    <button
                        type="button"
                        className="btn-danger"
                        onClick={onConfirm}
                        disabled={isLoggingOut}
                    >
                        {isLoggingOut ? "Signing out..." : "Sign out"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LogoutModal;

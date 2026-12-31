import { useEffect, useState } from "react";
import { api } from "./api.js";
import { Field, Modal, Notice } from "./ui.jsx";

const LOGO = `${import.meta.env.BASE_URL}nts-logo.png`;

export function AuthCard({ children, onSubmit, title = "XME" }) {
    return (
        <div className="auth-page">
            <form className="auth-card" onSubmit={onSubmit}>
                <div className="auth-brand">
                    <img src={LOGO} alt="NTS" width="52" height="26" />
                    <span>{title}</span>
                </div>
                {children}
            </form>
        </div>
    );
}

export function SignIn({ onSignedIn }) {
    const [userId, setUserId] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            onSignedIn((await api.login(userId, password)).user);
        } catch (err) {
            setError(err.message);
            setPassword("");
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthCard onSubmit={submit}>
            <p className="auth-text">Sign in to manage your company's details on the XME map.</p>
            <Notice>{error}</Notice>
            <Field label="Username">
                {(id) => <input id={id} className="auth-input" autoComplete="username" value={userId} onChange={(e) => setUserId(e.target.value)} required autoFocus />}
            </Field>
            <Field label="Password">
                {(id) => (
                    <input id={id} className="auth-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                )}
            </Field>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
            </button>
            <p className="muted small auth-secondary">No login yet, or forgot your password? Please contact NTS.</p>
        </AuthCard>
    );
}

function usePasswordForm(onDone) {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [repeat, setRepeat] = useState("");
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        if (next !== repeat) {
            setError({ field: "repeat", message: "The two new passwords are not the same." });
            return;
        }
        setBusy(true);
        setError(null);
        try {
            onDone((await api.changePassword(current, next)).user);
        } catch (err) {
            setError({ field: err.field, message: err.message });
            setBusy(false);
        }
    }

    const fieldError = (name) => (error?.field === name ? error.message : "");
    const general = error && !["currentPassword", "newPassword", "repeat"].includes(error.field) ? error.message : "";

    const fields = (currentLabel, inputClass = "") => (
        <>
            <Notice>{general}</Notice>
            <Field label={currentLabel} error={fieldError("currentPassword")}>
                {(id) => <input id={id} className={inputClass} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />}
            </Field>
            <Field label="New password" hint="At least 10 characters." error={fieldError("newPassword")}>
                {(id) => <input id={id} className={inputClass} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />}
            </Field>
            <Field label="Repeat new password" error={fieldError("repeat")}>
                {(id) => <input id={id} className={inputClass} type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />}
            </Field>
        </>
    );
    return { submit, busy, fields };
}

/** Shown after signing in with a temporary password. */
export function ChoosePassword({ user, onChanged, onSignOut }) {
    const form = usePasswordForm(onChanged);
    return (
        <AuthCard onSubmit={form.submit}>
            <p className="auth-text">
                Welcome, <strong>{user.username}</strong>. You signed in with a temporary password; choose your own to continue.
            </p>
            {form.fields("Temporary password", "auth-input")}
            <button type="submit" className="btn btn-primary btn-block" disabled={form.busy}>
                {form.busy ? "Saving…" : "Save password"}
            </button>
            <button type="button" className="link-btn auth-secondary" onClick={onSignOut}>
                Sign out
            </button>
        </AuthCard>
    );
}

/** From the account menu. */
export function ChangePasswordDialog({ onClose, onChanged }) {
    const [done, setDone] = useState(false);
    const form = usePasswordForm((user) => {
        onChanged(user);
        setDone(true);
    });
    return (
        <Modal title="Change password" onClose={onClose} width={420}>
            {done ? (
                <>
                    <Notice kind="success">Your password is changed. Other devices signed in with your account have been signed out.</Notice>
                    <div className="form-actions">
                        <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
                    </div>
                </>
            ) : (
                <form onSubmit={form.submit}>
                    {form.fields("Current password")}
                    <div className="form-actions">
                        <button type="button" className="btn" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={form.busy}>{form.busy ? "Saving…" : "Change password"}</button>
                    </div>
                </form>
            )}
        </Modal>
    );
}

/**
 * The page behind the link in an invite email (#/setup/<token>): the company chooses its
 * password and is signed in. The token is checked first, so an old link says so at once.
 */
export function SetupPassword({ token, onSignedIn }) {
    const [invite, setInvite] = useState(undefined); // undefined while checking, null when invalid
    const [invalid, setInvalid] = useState("");
    const [next, setNext] = useState("");
    const [repeat, setRepeat] = useState("");
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.inviteCheck(token)
            .then((data) => setInvite(data))
            .catch((err) => {
                setInvite(null);
                setInvalid(err.message);
            });
    }, [token]);

    async function submit(event) {
        event.preventDefault();
        if (next !== repeat) {
            setError({ field: "repeat", message: "The two passwords are not the same." });
            return;
        }
        setBusy(true);
        setError(null);
        try {
            onSignedIn((await api.inviteAccept(token, next)).user);
        } catch (err) {
            if (err.code === "INVITE_INVALID") {
                setInvite(null);
                setInvalid(err.message);
            } else {
                setError({ field: err.field, message: err.message });
            }
            setBusy(false);
        }
    }

    if (invite === undefined) {
        return (
            <AuthCard title="XME" onSubmit={(e) => e.preventDefault()}>
                <p className="auth-text">Checking your link…</p>
            </AuthCard>
        );
    }
    if (!invite) {
        return (
            <AuthCard title="XME" onSubmit={(e) => { e.preventDefault(); window.location.hash = "#/"; }}>
                <h2>Link not valid</h2>
                <p className="auth-text">{invalid}</p>
                <button type="submit" className="btn btn-primary btn-block">Go to sign in</button>
            </AuthCard>
        );
    }
    const fieldError = (name) => (error?.field === name ? error.message : "");
    return (
        <AuthCard title="XME" onSubmit={submit}>
            <h2>Choose your password</h2>
            <p className="auth-text">For <strong>{invite.companyName}</strong>. You sign in with this username and password from now on.</p>
            <Notice>{error && !error.field ? error.message : ""}</Notice>
            <Field label="Username">
                {(id) => <input id={id} className="auth-input" value={invite.username} readOnly autoComplete="username" />}
            </Field>
            <Field label="New password" hint="At least 10 characters, and not your username." error={fieldError("newPassword")}>
                {(id) => <input id={id} className="auth-input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required autoFocus />}
            </Field>
            <Field label="Repeat new password" error={fieldError("repeat")}>
                {(id) => <input id={id} className="auth-input" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />}
            </Field>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? "Saving…" : "Save password and sign in"}</button>
        </AuthCard>
    );
}

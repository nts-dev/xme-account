import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { AuthCard, ChoosePassword, SetupPassword, SignIn } from "./auth.jsx";
import CompanyHome from "./CompanyHome.jsx";

/** The link in an invite email is #/setup/<token>; everything else is the company page. */
function readRoute() {
    const setup = window.location.hash.match(/^#\/setup\/([A-Za-z0-9_-]+)$/);
    return setup ? { page: "setup", token: setup[1] } : { page: "home" };
}

export default function App() {
    // undefined while checking the session, null when signed out.
    const [user, setUser] = useState(undefined);
    const [route, setRoute] = useState(readRoute);

    useEffect(() => {
        api.me().then((data) => setUser(data.user)).catch(() => setUser(null));
        const onHash = () => setRoute(readRoute());
        const onSignedOut = () => setUser(null);
        window.addEventListener("hashchange", onHash);
        window.addEventListener("um:signed-out", onSignedOut);
        return () => {
            window.removeEventListener("hashchange", onHash);
            window.removeEventListener("um:signed-out", onSignedOut);
        };
    }, []);

    const signOut = useCallback(async () => {
        await api.logout().catch(() => {});
        setUser(null);
    }, []);

    if (route.page === "setup") {
        return (
            <SetupPassword
                token={route.token}
                onSignedIn={(signedIn) => {
                    setUser(signedIn);
                    window.location.hash = "#/";
                }}
            />
        );
    }
    if (user === undefined) return <div className="auth-page"><p className="muted">Loading…</p></div>;
    if (!user) return <SignIn onSignedIn={setUser} />;
    if (user.mustChangePassword) return <ChoosePassword user={user} onChanged={setUser} onSignOut={signOut} />;
    if (user.role !== "company") {
        // NTS staff accounts work in the User Management Program, not here.
        return (
            <AuthCard onSubmit={(e) => { e.preventDefault(); signOut(); }}>
                <h2>Not a company login</h2>
                <p className="auth-text">
                    <strong>{user.username}</strong> is an NTS staff account. This page is for companies on the XME map;
                    staff manage companies in the User Management Program.
                </p>
                <button type="submit" className="btn btn-primary btn-block">Sign out</button>
            </AuthCard>
        );
    }
    return <CompanyHome user={user} onUserChanged={setUser} onSignOut={signOut} />;
}

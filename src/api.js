// The User Management API in the XME backend. Its web address is /three-api/..., which Apache
// (and the Vite dev server) forward to /api/... on port 4000. The sign-in cookie is limited to this path.
// This page only uses the company routes; the staff routes are refused for company logins anyway.
const BASE = import.meta.env.VITE_API_BASE || "/three-api/xme-user-management";

export class ApiError extends Error {
    constructor(message, status, body) {
        super(message);
        this.status = status;
        this.code = body?.code;
        this.field = body?.field;
    }
}

async function request(method, path, body) {
    let res;
    try {
        res = await fetch(BASE + path, {
            method,
            credentials: "same-origin",
            headers: body !== undefined ? { "Content-Type": "application/json" } : {},
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError("Cannot reach the server. Check your connection and try again.", 0, null);
    }
    let data = null;
    try {
        data = await res.json();
    } catch {
        // Not JSON, for example a proxy error page.
    }
    if (!res.ok || data?.ok === false) {
        const error = new ApiError(data?.error || `The server answered ${res.status}.`, res.status, data);
        // A session that ended (signed out elsewhere, disabled, password reset) goes back to sign in.
        if (res.status === 401 && path !== "/xme-auth/login" && !path.startsWith("/xme-auth/invite/")) window.dispatchEvent(new Event("um:signed-out"));
        throw error;
    }
    return data;
}

const enc = encodeURIComponent;

export const api = {
    me: () => request("GET", "/xme-auth/me"),
    login: (username, password) => request("POST", "/xme-auth/login", { username, password }),
    logout: () => request("POST", "/xme-auth/logout", {}),
    changePassword: (currentPassword, newPassword) =>
        request("POST", "/xme-auth/change-password", { currentPassword, newPassword }),
    inviteCheck: (token) => request("POST", "/xme-auth/invite/check", { token }),
    inviteAccept: (token, newPassword) => request("POST", "/xme-auth/invite/accept", { token, newPassword }),

    myCompany: () => request("GET", "/xme-company"),
    updateMyCompany: (instanceId, values) => request("PATCH", `/xme-company/${enc(instanceId)}`, values),
};

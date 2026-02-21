const API_BASE = "http://localhost:5000";

/**
 * Get GitHub connection status for the logged-in user.
 * @param {string} token - JWT auth token
 * @returns {Promise<{connected: boolean, username: string|null}>}
 */
export async function getGitHubStatus(token) {
    const res = await fetch(`${API_BASE}/api/github/status`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch GitHub status");
    return res.json();
}

/**
 * Redirect the user to GitHub OAuth consent page.
 * The backend handles the redirect; we pass the JWT so the backend
 * knows which user is connecting.
 * @param {string} token - JWT auth token
 */
export function connectGitHub(token) {
    // We can't do a fetch redirect for OAuth — we open the backend URL directly.
    // The backend /connect endpoint reads the JWT from Authorization header,
    // but since this is a browser redirect we pass the token as a query param
    // which the backend will read as a fallback.
    window.location.href = `${API_BASE}/api/github/connect?token=${encodeURIComponent(token)}`;
}

/**
 * Disconnect GitHub from the logged-in user's account.
 * @param {string} token - JWT auth token
 */
export async function disconnectGitHub(token) {
    const res = await fetch(`${API_BASE}/api/github/disconnect`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to disconnect GitHub");
    return res.json();
}

/**
 * Push a solved problem's code to the user's GitHub repo.
 * @param {string} token - JWT auth token
 * @param {{ problemTitle: string, problemId: string, language: string, code: string }} payload
 */
export async function pushSolutionToGitHub(token, payload) {
    const res = await fetch(`${API_BASE}/api/github/push-solution`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.message || "Push failed"), { data });
    return data;
}

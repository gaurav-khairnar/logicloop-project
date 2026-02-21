import React, { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { connectGitHub, disconnectGitHub, getGitHubStatus } from "../services/githubService";

/**
 * GitHubConnect component
 * Shows GitHub connection status and connect/disconnect controls.
 * Can be used in Navbar or profile areas.
 */
const GitHubConnect = ({ compact = false }) => {
    const { token, isAuthenticated } = useAuth();
    const [status, setStatus] = useState({ connected: false, username: null });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchStatus = useCallback(async () => {
        if (!token) return;
        try {
            const data = await getGitHubStatus(token);
            setStatus(data);
        } catch {
            // Silently ignore status fetch errors
        }
    }, [token]);

    useEffect(() => {
        if (isAuthenticated) fetchStatus();
    }, [isAuthenticated, fetchStatus]);

    // Handle query params set by GitHub OAuth callback redirect
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const connected = params.get("github_connected");
        const githubUser = params.get("github_user");
        const githubError = params.get("github_error");

        if (connected === "true" && githubUser) {
            setStatus({ connected: true, username: githubUser });
            // Clean up URL
            const clean = new URL(window.location.href);
            clean.searchParams.delete("github_connected");
            clean.searchParams.delete("github_user");
            window.history.replaceState({}, "", clean.toString());
        }

        if (githubError) {
            setError(`GitHub connection failed: ${githubError.replace(/_/g, " ")}`);
            const clean = new URL(window.location.href);
            clean.searchParams.delete("github_error");
            window.history.replaceState({}, "", clean.toString());
        }
    }, []);

    const handleConnect = () => {
        if (!token) return;
        connectGitHub(token);
    };

    const handleDisconnect = async () => {
        if (!token) return;
        setLoading(true);
        setError(null);
        try {
            await disconnectGitHub(token);
            setStatus({ connected: false, username: null });
        } catch {
            setError("Failed to disconnect GitHub");
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated) return null;

    if (status.connected) {
        return (
            <div className="github-connect github-connect--connected" title={`Connected as @${status.username}`}>
                <span className="github-connect__icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                </span>
                {!compact && (
                    <>
                        <span className="github-connect__username">@{status.username}</span>
                        <button
                            className="github-connect__btn github-connect__btn--disconnect"
                            onClick={handleDisconnect}
                            disabled={loading}
                            title="Disconnect GitHub"
                        >
                            {loading ? "…" : "Disconnect"}
                        </button>
                    </>
                )}
                {error && <span className="github-connect__error">{error}</span>}
            </div>
        );
    }

    return (
        <div className="github-connect">
            <button
                className="github-connect__btn github-connect__btn--connect"
                onClick={handleConnect}
                disabled={loading}
                title="Connect your GitHub account"
            >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginRight: 6 }}>
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                Connect GitHub
            </button>
            {error && <span className="github-connect__error">{error}</span>}
        </div>
    );
};

export default GitHubConnect;

const express = require("express");
const axios = require("axios");
const User = require("../models/User");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Language to file extension mapping
const LANG_EXT = {
    java: "java",
    python: "py",
    cpp: "cpp",
    javascript: "js",
    c: "c",
};

// Slugify problem title for use as filename
function slugify(title) {
    return (title || "solution")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

// ─── GET /api/github/connect ─────────────────────────────────────────────────
// Redirect user to GitHub OAuth consent page.
// Accepts JWT via Authorization header OR ?token= query param (needed for browser redirects).
router.get("/connect", (req, res) => {
    if (!GITHUB_CLIENT_ID) {
        return res.status(500).json({ message: "GitHub OAuth not configured. Set GITHUB_CLIENT_ID in .env" });
    }

    // Try Authorization header first, then fall back to query param
    const authHeader = req.headers.authorization;
    const queryToken = req.query.token;
    const rawToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : queryToken;

    if (!rawToken) {
        return res.status(401).json({ message: "No token provided" });
    }

    let userId;
    try {
        const jwt = require("jsonwebtoken");
        const decoded = jwt.verify(rawToken, process.env.JWT_SECRET || "secret123");
        userId = decoded.userId;
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    // Pass userId as state so we can identify the user in the callback
    const state = Buffer.from(JSON.stringify({ userId })).toString("base64url");
    const scope = "repo";
    const redirectUrl =
        `https://github.com/login/oauth/authorize` +
        `?client_id=${GITHUB_CLIENT_ID}` +
        `&scope=${scope}` +
        `&state=${state}`;

    res.redirect(redirectUrl);
});


// ─── GET /api/github/callback ────────────────────────────────────────────────
// GitHub redirects here after user authorizes. Exchange code for access token.
router.get("/callback", async (req, res) => {
    const { code, state, error } = req.query;

    if (error) {
        return res.redirect(`${FRONTEND_URL}?github_error=${encodeURIComponent(error)}`);
    }

    if (!code || !state) {
        return res.redirect(`${FRONTEND_URL}?github_error=missing_params`);
    }

    let userId;
    try {
        const decoded = JSON.parse(Buffer.from(state, "base64url").toString("utf8"));
        userId = decoded.userId;
    } catch {
        return res.redirect(`${FRONTEND_URL}?github_error=invalid_state`);
    }

    try {
        // Exchange code for access token
        const tokenResponse = await axios.post(
            "https://github.com/login/oauth/access_token",
            {
                client_id: GITHUB_CLIENT_ID,
                client_secret: GITHUB_CLIENT_SECRET,
                code,
            },
            { headers: { Accept: "application/json" } }
        );

        const accessToken = tokenResponse.data.access_token;
        if (!accessToken) {
            return res.redirect(`${FRONTEND_URL}?github_error=no_token`);
        }

        // Fetch GitHub user info
        const userResponse = await axios.get("https://api.github.com/user", {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/vnd.github+json",
            },
        });

        const githubUsername = userResponse.data.login;

        // Save token and username to DB
        await User.findByIdAndUpdate(userId, {
            githubAccessToken: accessToken,
            githubUsername,
        });

        // Redirect back to frontend with success
        res.redirect(`${FRONTEND_URL}?github_connected=true&github_user=${encodeURIComponent(githubUsername)}`);
    } catch (err) {
        console.error("GitHub callback error:", err.message);
        res.redirect(`${FRONTEND_URL}?github_error=server_error`);
    }
});

// ─── GET /api/github/status ──────────────────────────────────────────────────
// Returns whether the logged-in user has connected GitHub
router.get("/status", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("githubUsername githubAccessToken");
        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({
            connected: Boolean(user.githubAccessToken),
            username: user.githubUsername || null,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// ─── DELETE /api/github/disconnect ───────────────────────────────────────────
// Remove stored GitHub token
router.delete("/disconnect", authMiddleware, async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.userId, {
            githubAccessToken: null,
            githubUsername: null,
        });
        res.json({ message: "GitHub disconnected" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// ─── POST /api/github/push-solution ──────────────────────────────────────────
// Push solved code to user's GitHub repo
router.post("/push-solution", authMiddleware, async (req, res) => {
    const { problemTitle, problemId, language, code } = req.body;

    if (!problemTitle || !language || !code) {
        return res.status(400).json({ message: "problemTitle, language, and code are required" });
    }

    try {
        const user = await User.findById(req.userId).select("githubAccessToken githubUsername");
        if (!user) return res.status(404).json({ message: "User not found" });

        if (!user.githubAccessToken) {
            return res.status(403).json({
                message: "GitHub not connected. Please connect your GitHub account first.",
                needsConnect: true,
            });
        }

        const token = user.githubAccessToken;
        const owner = user.githubUsername;
        const repo = "logicloop-solutions";
        const ext = LANG_EXT[language] || "txt";
        const slug = slugify(problemTitle);
        const filePath = `solutions/${language}/${slug}.${ext}`;

        const githubHeaders = {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        };

        // ── Ensure repo exists (create if not) ──────────────────────────────────
        try {
            await axios.get(`https://api.github.com/repos/${owner}/${repo}`, {
                headers: githubHeaders,
            });
        } catch (repoErr) {
            if (repoErr.response?.status === 404) {
                // Create the repo
                await axios.post(
                    "https://api.github.com/user/repos",
                    {
                        name: repo,
                        description: "My solutions from LogicLoop – a LeetCode-style coding platform",
                        private: false,
                        auto_init: true,
                    },
                    { headers: githubHeaders }
                );
                // Wait a moment for GitHub to initialize the repo
                await new Promise((r) => setTimeout(r, 1500));
            } else {
                throw repoErr;
            }
        }

        // ── Check if file already exists (to get SHA for update) ────────────────
        let existingSha = null;
        try {
            const existingFile = await axios.get(
                `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
                { headers: githubHeaders }
            );
            existingSha = existingFile.data.sha;
        } catch (fileErr) {
            if (fileErr.response?.status !== 404) throw fileErr;
        }

        // ── Create or update the file ────────────────────────────────────────────
        const content = Buffer.from(code, "utf8").toString("base64");
        const commitMessage = `Solve: ${problemTitle} [LogicLoop]`;

        const payload = {
            message: commitMessage,
            content,
            ...(existingSha ? { sha: existingSha } : {}),
        };

        const fileResponse = await axios.put(
            `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
            payload,
            { headers: githubHeaders }
        );

        const fileUrl = fileResponse.data.content?.html_url;
        const commitUrl = fileResponse.data.commit?.html_url;

        res.json({
            message: existingSha ? "Solution updated on GitHub!" : "Solution pushed to GitHub!",
            fileUrl,
            commitUrl,
            repo: `https://github.com/${owner}/${repo}`,
        });
    } catch (err) {
        console.error("GitHub push error:", err.response?.data || err.message);

        // Handle expired/revoked token
        if (err.response?.status === 401) {
            await User.findByIdAndUpdate(req.userId, {
                githubAccessToken: null,
                githubUsername: null,
            });
            return res.status(401).json({
                message: "GitHub token expired. Please reconnect your GitHub account.",
                needsConnect: true,
            });
        }

        res.status(500).json({
            message: err.response?.data?.message || "Failed to push to GitHub",
        });
    }
});

module.exports = router;

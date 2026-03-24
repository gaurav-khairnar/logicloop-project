import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleUserRound, Flame, ChevronDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import './NavbarFooter.css';
import logoImg from '../assets/logo.png';
import { useAuth } from "../context/AuthContext";
import GitHubConnect from "./GitHubConnect";

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, logout, profile, streak, streakSolvedToday, token } = useAuth();
  const [streakChipLoading, setStreakChipLoading] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const initials = useMemo(() => {
    const source = profile?.name || profile?.email || "U";
    const text = source.trim();
    if (!text) return "U";
    return text[0].toUpperCase();
  }, [profile]);

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen]);

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    alert("Logged out successfully!");
    navigate("/login");
  };

  const handleMenuNavigation = (path) => {
    setIsMenuOpen(false);
    navigate(path);
  };

  // Fetch today's streak question and navigate to it
  const handleStreakChipClick = useCallback(async () => {
    if (streakChipLoading || !token) return;
    setStreakChipLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/streak/today', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch streak question');
      const data = await res.json();
      if (data?.question?._id) {
        navigate(`/problem/${data.question._id}`);
      }
    } catch (err) {
      console.error('[Navbar] streak chip navigation error:', err);
    } finally {
      setStreakChipLoading(false);
    }
  }, [streakChipLoading, token, navigate]);

  return (
    <nav className="navbar">
      <div className="nav-container">
        <img src={logoImg} className="nav-logo-img" alt="logo" />

        <Link to="/" className="nav-logo">
          Logic<span>Loop</span>
        </Link>

        <ul className="nav-menu">
          <li><Link to="/">Home</Link></li>
          <li><Link to="/problems">Problems</Link></li>
        </ul>

        <div className="nav-auth">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="login-btn">Login</Link>
              <Link to="/signup" className="signup-btn">Get Started</Link>
            </>
          ) : (
            <div className="profile-shell" ref={menuRef}>
              <GitHubConnect compact />

              <button
                type="button"
                className={`streak-chip ${streakSolvedToday ? 'solved' : ''} ${streakChipLoading ? 'loading' : ''}`}
                aria-label={`Current streak ${streak}. ${streakSolvedToday ? 'Solved today! Click to view.' : 'Click to solve today\'s challenge!'}`}
                title={streakSolvedToday ? "✅ Solved today! Click to view the problem." : "🔥 Click to solve today's challenge!"}
                onClick={handleStreakChipClick}
                disabled={streakChipLoading}
              >
                <Flame size={14} color={streakSolvedToday ? "#ff6b6b" : "currentColor"} />
                <span>{streakChipLoading ? '...' : streak}</span>
                {streakSolvedToday && !streakChipLoading && <span className="streak-check">✓</span>}
              </button>

              <button
                type="button"
                className="profile-trigger"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label="Open profile menu"
                onClick={() => setIsMenuOpen((prev) => !prev)}
              >
                <span className="avatar-badge">{initials}</span>
                <CircleUserRound size={18} />
                <ChevronDown size={14} />
              </button>

              {isMenuOpen && (
                <div className="profile-menu" role="menu" aria-label="Profile options">
                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item"
                    onClick={() => handleMenuNavigation("/profile")}
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item"
                    onClick={() => handleMenuNavigation("/activity")}
                  >
                    Progress / Activity
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="profile-menu-item logout-item"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

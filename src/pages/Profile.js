import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Profile.css";

const Profile = () => {
  const { token, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/user/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.status === 401) {
          logout();
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch profile");

        const data = await res.json();
        setProfile(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchProfile();
  }, [token, logout]);

  if (loading) return <div className="profile-container loading">Loading profile...</div>;
  if (error) return <div className="profile-container error">{error}</div>;
  if (!profile) return null;

  const easy = profile?.solvedProblems?.easy || 0;
  const medium = profile?.solvedProblems?.medium || 0;
  const hard = profile?.solvedProblems?.hard || 0;
  const total = profile?.totalSolved || (easy + medium + hard);

  const initial = profile.username ? profile.username[0].toUpperCase() : "U";

  return (
    <div className="profile-wrapper">
      <div className="profile-container">
        
        {/* Header Section */}
        <div className="profile-header">
          <div className="profile-avatar">{initial}</div>
          <div className="profile-info">
            <h1 className="profile-name">{profile.username}</h1>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          
          <div className="stat-card streak-card">
            <h3>🔥 Streak</h3>
            <div className="streak-stats">
              <div className="streak-item">
                <span className="streak-value current">{profile?.streak?.current || 0}</span>
                <span className="streak-label">Current</span>
              </div>
              <div className="streak-item">
                <span className="streak-value longest">{profile?.streak?.longest || 0}</span>
                <span className="streak-label">Longest</span>
              </div>
            </div>
          </div>

          <div className="stat-card solved-card">
            <h3>✅ Solved</h3>
            <div className="solved-total">
              <span className="total-num">{total}</span>
              <span className="total-label">Total Problems</span>
            </div>
            <div className="difficulty-breakdown">
              <div className="diff-item easy">
                <span>Easy</span>
                <strong>{easy}</strong>
              </div>
              <div className="diff-item medium">
                <span>Medium</span>
                <strong>{medium}</strong>
              </div>
              <div className="diff-item hard">
                <span>Hard</span>
                <strong>{hard}</strong>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Profile;

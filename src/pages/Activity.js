import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Activity.css";

const Activity = () => {
  const { token, logout } = useAuth();
  const [activity, setActivity] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [actRes, subRes] = await Promise.all([
          fetch("http://localhost:5000/api/user/activity", { headers: { Authorization: `Bearer ${token}` } }),
          fetch("http://localhost:5000/api/user/submissions", { headers: { Authorization: `Bearer ${token}` } })
        ]);
        
        if (actRes.status === 401 || subRes.status === 401) {
          logout();
          return;
        }

        if (!actRes.ok || !subRes.ok) throw new Error("Failed to fetch activity data");

        const actData = await actRes.json();
        const subData = await subRes.json();

        setActivity(actData);
        setSubmissions(subData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchData();
  }, [token, logout]);

  if (loading) return <div className="activity-container loading">Loading activity...</div>;
  if (error) return <div className="activity-container error">{error}</div>;

  // Build 30-day heatmap grid
  const today = new Date();
  const days = [];
  const activityMap = new Map(activity.map(a => [a.date, a.count]));

  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const count = activityMap.get(dateStr) || 0;
    days.push({ date: dateStr, count });
  }

  const getIntensityClass = (count) => {
    if (count === 0) return "level-0";
    if (count === 1) return "level-1";
    if (count <= 3) return "level-2";
    if (count <= 5) return "level-3";
    return "level-4";
  };

  return (
    <div className="activity-wrapper">
      <div className="activity-container">
        
        <h2>Activity (Last 30 Days)</h2>
        
        <div className="heatmap-container">
          <div className="heatmap-grid">
            {days.map(day => (
              <div 
                key={day.date} 
                className={`heatmap-cell ${getIntensityClass(day.count)}`} 
                title={`${day.date}: ${day.count} submissions`}
              />
            ))}
          </div>
          <div className="heatmap-legend">
            <span>Less</span>
            <div className="heatmap-cell level-0"></div>
            <div className="heatmap-cell level-1"></div>
            <div className="heatmap-cell level-2"></div>
            <div className="heatmap-cell level-3"></div>
            <div className="heatmap-cell level-4"></div>
            <span>More</span>
          </div>
        </div>

        <h2 className="section-title">Recent Submissions</h2>
        <div className="submissions-table-wrapper">
          {submissions.length === 0 ? (
            <p className="no-data">No submissions yet. Start coding!</p>
          ) : (
            <table className="submissions-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Problem ID</th>
                  <th>Language</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((sub, idx) => (
                  <tr key={idx}>
                    <td>{new Date(sub.createdAt).toLocaleString()}</td>
                    <td>{sub.problemId.slice(-6)}</td>
                    <td>{sub.language}</td>
                    <td>
                      <span className={`verdict-badge ${sub.verdict === 'AC' ? 'ac' : 'fail'}`}>
                        {sub.verdict}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
};

export default Activity;

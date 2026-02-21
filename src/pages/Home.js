import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Mic, MessageSquare } from 'lucide-react';
import editorImage from '../assets/code.png';
import startSound from '../assets/game-start.mp3';
import { useAuth } from '../context/AuthContext';
import { readProgressMap } from "../utils/persistence";

// import './App.css';
const getSolvedCount = (profile) => {
  try {
    const progress = readProgressMap(profile);
    return Object.values(progress).filter((value) => value === "Solved").length;
  } catch {
    return 0;
  }
};

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, profile, streak } = useAuth();
  const [solvedCount, setSolvedCount] = useState(0);

  // Audio object
  const audio = new Audio(startSound);

  const playSound = () => {
    audio.currentTime = 0;
    audio.play().catch(error => {
      console.log(
        "Sound play!",
        error
      );
      });
  };

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const refreshSolvedCount = () => setSolvedCount(getSolvedCount(profile));
    refreshSolvedCount();
    window.addEventListener("focus", refreshSolvedCount);
    return () => window.removeEventListener("focus", refreshSolvedCount);
  }, [isAuthenticated, profile]);

  const displayName = useMemo(() => {
    if (!profile) return "Coder";
    if (profile.name) return profile.name;
    if (profile.email) return profile.email.split("@")[0];
    return "Coder";
  }, [profile]);

  if (isAuthenticated) {
    return (
      <div className="container home-dashboard">
        <section className="dashboard-hero">
          <h1 className="dashboard-title">Welcome back, {displayName}</h1>
          <p className="dashboard-subtitle">
            Stay consistent and keep improving. Your next solve is one click away.
          </p>
          <button
            className="start-coding-btn dashboard-cta"
            onClick={() => navigate('/problems')}
          >
            Explore Problems
          </button>
        </section>

        <section className="dashboard-stats-grid" aria-label="Practice summary">
          <article className="feature-card dashboard-stat-card">
            <h3>Current Streak</h3>
            <p className="dashboard-stat-value">🔥 {streak}</p>
          </article>
          <article className="feature-card dashboard-stat-card">
            <h3>Solved Problems</h3>
            <p className="dashboard-stat-value">{solvedCount}</p>
          </article>
          <article className="feature-card dashboard-stat-card">
            <h3>Today&apos;s Focus</h3>
            <p>Work through one medium challenge to maintain momentum.</p>
          </article>
        </section>
      </div>
    );
  }

  return (
    <div className="container">
      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            CODE BEYOND <br /> LIMITS...!
          </h1>
          <p className="hero-subtitle">
            Innovate, Learn, and Conquer Challenges.
          </p>
          <button
            className="start-coding-btn"
            onClick={() => {
              playSound();
              navigate('/login');
            }}
          >
            START CODING NOW
          </button>
        </div>

        <div className="editor-display">
          <img src={editorImage} alt="Editor" />
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="features-section">
        <h2 className="section-title">UNIQUE FEATURES</h2>

        <div className="features-grid">
          <div className="feature-card">
            <Bot size={48} color="var(--neon-blue)" />
            <h3>AI Debugger</h3>
            <p>Hints and assistance from AI.</p>
          </div>

          <div className="feature-card">
            <Mic size={48} color="var(--neon-purple)" />
            <h3>Voice-to-Code</h3>
            <p>Code using your voice.</p>
          </div>

          <div className="feature-card">
            <MessageSquare size={48} color="#00E5FF" />
            <h3>Regional Help</h3>
            <p>Learn in Marathi/Hindi.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./ProblemStyle.css";
import { useAuth } from "../context/AuthContext";
import { readProgressMap, writeProgressMap } from "../utils/persistence";

const DIFFICULTY_OPTIONS = ["All", "Easy", "Medium", "Hard"];
const STATIC_TOPIC_OPTIONS = ["All", "Array", "String", "Math", "Two Pointers", "Graph"];
const DEFAULT_UI_STATE = {
  searchInput: "",
  searchQuery: "",
  difficulty: "All",
  topic: "All"
};
const ProgressBadge = ({ status }) => (
  <span className={`pl-progress-badge ${status.toLowerCase()}`}>{status}</span>
);

const DifficultyPills = ({ selected, onChange }) => (
  <div className="pl-pill-group" role="group" aria-label="Filter by difficulty">
    {DIFFICULTY_OPTIONS.map((option) => (
      <button
        key={option}
        type="button"
        className={`pl-pill ${selected === option ? "active" : ""}`}
        onClick={() => onChange(option)}
        aria-pressed={selected === option}
      >
        {option}
      </button>
    ))}
  </div>
);

const getProblemTopics = (problem) => {
  const rawTopics = Array.isArray(problem.topics)
    ? problem.topics
    : Array.isArray(problem.topicTags)
      ? problem.topicTags
      : [];
  return rawTopics.filter(Boolean);
};

const normalizeProgressMap = (rawProgress) => {
  const safeProgress = {};
  Object.entries(rawProgress || {}).forEach(([problemId, value]) => {
    const normalized =
      value === "Solved" || value === "Attempted" ? value : "Unattempted";
    safeProgress[problemId] = normalized;
  });
  return safeProgress;
};

const ProblemList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile } = useAuth();

  const [dataState, setDataState] = useState({
    status: "idle",
    problems: [],
    error: null
  });
  const [uiState, setUiState] = useState(DEFAULT_UI_STATE);
  const [interactionState, setInteractionState] = useState({
    focusedRowId: null
  });
  const [progressByProblemId, setProgressByProblemId] = useState({});

  useEffect(() => {
    const initialSearch = searchParams.get("search") || "";
    const initialDifficulty = searchParams.get("difficulty") || "All";
    const initialTopic = searchParams.get("topic") || "All";
    const safeDifficulty = DIFFICULTY_OPTIONS.includes(initialDifficulty)
      ? initialDifficulty
      : "All";

    setUiState({
      searchInput: initialSearch,
      searchQuery: initialSearch,
      difficulty: safeDifficulty,
      topic: initialTopic
    });
  }, [searchParams]);

  useEffect(() => {
    const handler = window.setTimeout(() => {
      setUiState((prev) => ({ ...prev, searchQuery: prev.searchInput.trim() }));
    }, 250);

    return () => window.clearTimeout(handler);
  }, [uiState.searchInput]);

  useEffect(() => {
    const params = {};
    if (uiState.searchQuery) params.search = uiState.searchQuery;
    if (uiState.difficulty !== "All") params.difficulty = uiState.difficulty;
    if (uiState.topic !== "All") params.topic = uiState.topic;
    setSearchParams(params, { replace: true });
  }, [uiState.searchQuery, uiState.difficulty, uiState.topic, setSearchParams]);

  useEffect(() => {
    setDataState((prev) => ({ ...prev, status: "loading", error: null }));
    fetch("http://localhost:5000/api/problems")
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load problems.");
        return res.json();
      })
      .then((problems) => {
        setDataState({ status: "ready", problems, error: null });
      })
      .catch((err) => {
        console.error("Error fetching problems:", err);
        setDataState({ status: "error", problems: [], error: err.message });
      });
  }, []);

  useEffect(() => {
    try {
      const raw = readProgressMap(profile);
      setProgressByProblemId(normalizeProgressMap(raw));
    } catch (error) {
      console.error("Unable to read problem progress:", error);
      setProgressByProblemId({});
    }
  }, [profile]);

  const topicOptions = useMemo(() => {
    const dynamicTopics = new Set();
    dataState.problems.forEach((problem) => {
      getProblemTopics(problem).forEach((topic) => dynamicTopics.add(topic));
    });
    return Array.from(new Set([...STATIC_TOPIC_OPTIONS, ...dynamicTopics]));
  }, [dataState.problems]);

  const filteredProblems = useMemo(() => {
    return dataState.problems.filter((problem) => {
      const title = problem.title || "";
      const difficulty = problem.difficulty || "";
      const matchesSearch =
        !uiState.searchQuery ||
        title.toLowerCase().includes(uiState.searchQuery.toLowerCase());
      const matchesDifficulty =
        uiState.difficulty === "All" || difficulty === uiState.difficulty;
      const topics = getProblemTopics(problem);
      const matchesTopic =
        uiState.topic === "All" || topics.includes(uiState.topic);
      return matchesSearch && matchesDifficulty && matchesTopic;
    });
  }, [dataState.problems, uiState.searchQuery, uiState.difficulty, uiState.topic]);

  const solvedCount = useMemo(
    () =>
      dataState.problems.filter(
        (problem) => progressByProblemId[problem._id] === "Solved"
      ).length,
    [dataState.problems, progressByProblemId]
  );

  const setProgressForProblem = (problemId, nextStatus) => {
    setProgressByProblemId((prev) => {
      const next = { ...prev, [problemId]: nextStatus };
      writeProgressMap(profile, next);
      return next;
    });
  };

  const handleOpenProblem = (problemId) => {
    const currentStatus = progressByProblemId[problemId] || "Unattempted";
    if (currentStatus === "Unattempted") {
      setProgressForProblem(problemId, "Attempted");
    }
    navigate(`/problem/${problemId}`);
  };

  const getProgressStatus = (problemId) =>
    progressByProblemId[problemId] || "Unattempted";

  const getAcceptanceRate = (problem) => {
    if (typeof problem.acceptanceRate === "number") return `${problem.acceptanceRate}%`;
    if (typeof problem.acceptance_rate === "number") return `${problem.acceptance_rate}%`;
    return "—";
  };

  if (dataState.status === "loading") return <div className="loader">Loading...</div>;
  if (dataState.status === "error")
    return <div className="loader">Failed to load problems: {dataState.error}</div>;

  return (
    <div className="problem-list-container pl-shell">
      <header className="pl-header">
        <h1 className="main-heading">Explore Problems</h1>
        <p className="pl-stats" aria-live="polite">
          Solved {solvedCount}/{dataState.problems.length}
        </p>
      </header>

      <section className="pl-controls" aria-label="Problem discovery controls">
        <label className="pl-search-label" htmlFor="problem-search">
          Search
        </label>
        <input
          id="problem-search"
          className="pl-search-input"
          type="search"
          placeholder="Search by title"
          value={uiState.searchInput}
          onChange={(event) =>
            setUiState((prev) => ({ ...prev, searchInput: event.target.value }))
          }
          aria-label="Search problems by title"
        />

        <DifficultyPills
          selected={uiState.difficulty}
          onChange={(difficulty) =>
            setUiState((prev) => ({ ...prev, difficulty }))
          }
        />

        <label className="pl-search-label" htmlFor="topic-filter">
          Topic
        </label>
        <select
          id="topic-filter"
          className="pl-topic-select"
          value={uiState.topic}
          onChange={(event) =>
            setUiState((prev) => ({ ...prev, topic: event.target.value }))
          }
          aria-label="Filter by topic"
        >
          {topicOptions.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </section>

      <div className="table-container">
        <table className="problem-table">
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Title</th>
              <th scope="col">Difficulty</th>
              <th scope="col">Acceptance</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredProblems.length === 0 ? (
              <tr>
                <td colSpan="5" className="pl-empty">
                  No problems match current filters.
                </td>
              </tr>
            ) : (
              filteredProblems.map((problem) => {
                const progressStatus = getProgressStatus(problem._id);
                return (
                  <tr
                    key={problem._id}
                    role="link"
                    tabIndex={0}
                    className={`pl-row ${interactionState.focusedRowId === problem._id ? "is-focused" : ""}`}
                    onClick={() => handleOpenProblem(problem._id)}
                    onFocus={() =>
                      setInteractionState({ focusedRowId: problem._id })
                    }
                    onBlur={() => setInteractionState({ focusedRowId: null })}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleOpenProblem(problem._id);
                      }
                    }}
                    aria-label={`Open ${problem.title}`}
                  >
                    <td>
                      <ProgressBadge status={progressStatus} />
                    </td>
                    <td className="problem-title">{problem.title}</td>
                    <td>
                      <span className={`diff-badge ${problem.difficulty.toLowerCase()}`}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td className="pl-acceptance">{getAcceptanceRate(problem)}</td>
                    <td>
                      <button
                        type="button"
                        className="solve-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleOpenProblem(problem._id);
                        }}
                      >
                        Solve
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProblemList;

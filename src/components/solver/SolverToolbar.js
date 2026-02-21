import React from "react";
import {
  Play,
  SendHorizontal,
  Save,
  ThumbsUp,
  ThumbsDown,
  Star,
  Share2,
  PanelsTopLeft
} from "lucide-react";

const SolverToolbar = ({
  status,
  saveLabel,
  reaction,
  isStarred,
  isRunDisabled,
  isSubmitDisabled,
  onRun,
  onSubmit,
  onReactionChange,
  onStarToggle
}) => {
  const isRunning = status === "RUNNING";
  const isSubmitting = status === "SUBMITTING";

  return (
    <header className="solver-toolbar">
      <div className="toolbar-primary">
        <button
          type="button"
          className="toolbar-btn run"
          onClick={onRun}
          disabled={isRunDisabled}
        >
          <Play size={14} />
          {isRunning ? "Running..." : "Run"}
        </button>
        <button
          type="button"
          className="toolbar-btn submit"
          onClick={onSubmit}
          disabled={isSubmitDisabled}
        >
          <SendHorizontal size={14} />
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </div>

      <div className="toolbar-secondary">
        <span className="save-indicator" aria-live="polite">
          <Save size={14} />
          {saveLabel}
        </span>

        <button
          type="button"
          className={`toolbar-icon-btn ${reaction === "like" ? "active" : ""}`}
          onClick={() => onReactionChange(reaction === "like" ? "none" : "like")}
          aria-label="Like problem"
        >
          <ThumbsUp size={15} />
        </button>
        <button
          type="button"
          className={`toolbar-icon-btn ${reaction === "dislike" ? "active" : ""}`}
          onClick={() => onReactionChange(reaction === "dislike" ? "none" : "dislike")}
          aria-label="Dislike problem"
        >
          <ThumbsDown size={15} />
        </button>
        <button
          type="button"
          className={`toolbar-icon-btn ${isStarred ? "active" : ""}`}
          onClick={onStarToggle}
          aria-label="Favorite problem"
        >
          <Star size={15} />
        </button>
        <button type="button" className="toolbar-icon-btn" aria-label="Share problem">
          <Share2 size={15} />
        </button>
        <button type="button" className="toolbar-icon-btn" aria-label="Open codespace placeholder">
          <PanelsTopLeft size={15} />
          <span className="toolbar-icon-label">Codespace</span>
        </button>
      </div>
    </header>
  );
};

export default SolverToolbar;

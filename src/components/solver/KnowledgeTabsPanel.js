import React from "react";

const KnowledgeTabsPanel = ({
  title,
  difficulty,
  tabs,
  activeTabKey,
  onTabChange,
  contentRef
}) => {
  const activeTab = tabs.find((tab) => tab.key === activeTabKey) || tabs[0];

  return (
    <section className="knowledge-panel" aria-label="Problem knowledge">
      <header className="knowledge-header">
        <div>
          <h2 className="knowledge-title">{title}</h2>
          <span className={`knowledge-difficulty ${difficulty.toLowerCase()}`}>
            {difficulty}
          </span>
        </div>
      </header>

      <nav className="knowledge-tabs" aria-label="Problem tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`knowledge-tab ${activeTabKey === tab.key ? "active" : ""}`}
            onClick={() => onTabChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div ref={contentRef} className="knowledge-content">
        {activeTab.content}
      </div>
    </section>
  );
};

export default KnowledgeTabsPanel;


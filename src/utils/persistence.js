const LEGACY_PROGRESS_KEY = "logicloop_problem_progress";

export const getUserScope = (profile) => {
  const email = profile?.email?.trim().toLowerCase();
  if (email) return email;
  return "anonymous";
};

export const getProgressStorageKey = (profile) =>
  `logicloop_problem_progress:${getUserScope(profile)}`;

export const readProgressMap = (profile) => {
  const scopedKey = getProgressStorageKey(profile);
  try {
    const scoped = JSON.parse(localStorage.getItem(scopedKey) || "{}");
    if (Object.keys(scoped).length > 0) return scoped;

    // Backward compatibility: one-time fallback to legacy shared key.
    const legacy = JSON.parse(localStorage.getItem(LEGACY_PROGRESS_KEY) || "{}");
    if (Object.keys(legacy).length > 0) {
      localStorage.setItem(scopedKey, JSON.stringify(legacy));
      return legacy;
    }
    return {};
  } catch {
    return {};
  }
};

export const writeProgressMap = (profile, progressMap) => {
  localStorage.setItem(getProgressStorageKey(profile), JSON.stringify(progressMap || {}));
};

export const getSolverDraftKey = (profile, problemId) =>
  `logicloop_solver_draft:${getUserScope(profile)}:${problemId}`;

export const readSolverDraft = (profile, problemId) => {
  try {
    return JSON.parse(localStorage.getItem(getSolverDraftKey(profile, problemId)) || "{}");
  } catch {
    return {};
  }
};

export const writeSolverDraft = (profile, problemId, draft) => {
  localStorage.setItem(getSolverDraftKey(profile, problemId), JSON.stringify(draft || {}));
};

export const clearSolverDraftForProblem = (profile, problemId) => {
  localStorage.removeItem(getSolverDraftKey(profile, problemId));
};

export const clearAllSolverDraftsForProfile = (profile) => {
  const prefix = `logicloop_solver_draft:${getUserScope(profile)}:`;
  const keysToDelete = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && key.startsWith(prefix)) keysToDelete.push(key);
  }
  keysToDelete.forEach((key) => localStorage.removeItem(key));
};


const pythonAdapter = require("./adapters/python.adapter");
const javaAdapter = require("./adapters/java.adapter");
const cppAdapter = require("./adapters/cpp.adapter");
const stdinAdapter = require("./adapters/stdin.adapter");

const SUPPORTED_MODELS = {
  FUNCTION: "FUNCTION",
  STDIN: "STDIN"
};

const normalizeLanguage = (language) => {
  const mapping = { java: "java", python: "python", cpp: "c++", "c++": "c++" };
  return mapping[language] || language;
};

const getLanguageKey = (language) => {
  const normalized = normalizeLanguage(language);
  if (normalized === "c++") return "cpp";
  return normalized;
};

const getAdapterForLanguage = (languageKey) => {
  if (languageKey === "python") return pythonAdapter;
  if (languageKey === "java") return javaAdapter;
  if (languageKey === "cpp") return cppAdapter;
  return null;
};

const resolveExecutionModel = (problem) => {
  const model = (problem?.executionModel || SUPPORTED_MODELS.FUNCTION).toUpperCase();
  if (model === SUPPORTED_MODELS.STDIN) return SUPPORTED_MODELS.STDIN;
  return SUPPORTED_MODELS.FUNCTION;
};

const resolveFunctionSignature = (problem, languageKey) => {
  const normalizeSignature = (signature) => {
    if (!signature || !signature.functionName) return null;
    return signature;
  };

  if (problem?.functionSignatures && problem.functionSignatures[languageKey]) {
    return normalizeSignature(problem.functionSignatures[languageKey]);
  }
  if (problem?.functionSignature) return normalizeSignature(problem.functionSignature);
  return null;
};

const buildExecutable = ({
  userCode,
  stdin,
  language,
  executionModel,
  functionSignature
}) => {
  const languageKey = getLanguageKey(language);
  const runtimeLanguage = normalizeLanguage(language);

  if (executionModel === SUPPORTED_MODELS.STDIN) {
    return {
      runtimeLanguage,
      executableSourceCode: stdinAdapter.buildExecutable({ userCode, stdin })
    };
  }

  const adapter = getAdapterForLanguage(languageKey);
  if (!adapter) {
    throw new Error(`Unsupported language adapter for ${language}`);
  }
  if (!functionSignature || !functionSignature.functionName) {
    throw new Error("Function execution requires functionSignature.functionName");
  }

  return {
    runtimeLanguage,
    executableSourceCode: adapter.buildExecutable({
      userCode,
      stdin,
      functionSignature
    })
  };
};

module.exports = {
  SUPPORTED_MODELS,
  normalizeLanguage,
  getLanguageKey,
  resolveExecutionModel,
  resolveFunctionSignature,
  buildExecutable
};

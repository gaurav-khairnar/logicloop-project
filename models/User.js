const mongoose = require("mongoose");

const solvedProblemSchema = new mongoose.Schema({
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
  title: { type: String, default: "" },
  difficulty: { type: String, default: "" },
  language: { type: String, default: "" },
  solvedAt: { type: Date, default: Date.now }
}, { _id: false });

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true }, // Keep for backwards compatibility
  username: { type: String, default: null }, // Fallback to name if null in frontend
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  githubAccessToken: { type: String, default: null },
  githubUsername: { type: String, default: null },

  solvedProblems: {
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 }
  },

  submissions: [
    {
      problemId: String,
      verdict: String,
      language: String,
      createdAt: { type: Date, default: Date.now }
    }
  ],

  streak: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastSubmissionDate: { type: Date, default: null }
  },
  
  joinedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", UserSchema);

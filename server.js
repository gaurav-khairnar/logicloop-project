require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./mongo");

const problemRoutes = require("./routes/problemRoutes");
const authRoutes = require("./routes/auth");
const judgeRoutes = require('./routes/judgeRoutes');
const githubRoutes = require('./routes/githubRoutes');
const streakRoutes = require('./routes/streakRoutes');
const userRoutes = require('./routes/userRoutes');

// NOTE: compilerRoutes (/api/compiler/run) has been permanently deleted.
// All direct execution goes through /api/judge/execute.
// All queue-based async execution goes through /api/judge/submit + /result/:jobId.

const app = express();
app.use(cors());
app.use(express.json());

connectDB();

app.use("/api/problems", problemRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/judge', judgeRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/streak', streakRoutes);
app.use('/api/user', userRoutes);

app.get("/", (req, res) => {
  res.send("Backend running 🚀");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`🚀 Server started on port ${PORT}`);

  // ── Docker health check ────────────────────────────────────────────────────
  const { healthCheck } = require('./execution/dockerRuntimeClient');
  const health = await healthCheck();

  if (health.healthy) {
    console.log('✅ Docker execution engine: Ready');
  } else {
    console.error('⚠️  Docker execution engine: NOT READY');
    console.error('   Error:', health.error);
    if (health.missingImages) {
      console.error('   Missing images:', health.missingImages.join(', '));
    }
    console.error('   Run: cd backend && docker-compose build');
  }

  // ── Start the BullMQ judge worker ──────────────────────────────────────────
  // The worker runs in-process for development.
  // In production, deploy workers/judgeWorker.js as a separate process/container.
  try {
    const { createWorker } = require('./workers/judgeWorker');
    createWorker();
  } catch (err) {
    console.error('⚠️  Judge worker failed to start:', err.message);
    console.error('   Ensure Redis is running: docker run -d -p 6379:6379 redis');
  }
});


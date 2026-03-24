const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

/**
 * GET /api/user/profile
 * Returns the authenticated user's profile and aggregate stats.
 */
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('name username solvedProblems streak');
    if (!user) return res.status(404).json({ message: 'User not found' });

    return res.json({
      username: user.username || user.name,
      solvedProblems: user.solvedProblems,
      streak: user.streak,
      totalSolved: user.solvedProblems.easy + user.solvedProblems.medium + user.solvedProblems.hard
    });
  } catch (err) {
    console.error('[userRoutes] GET /profile error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * GET /api/user/activity
 * Returns last 30 days activity using MongoDB aggregation.
 */
router.get('/activity', authMiddleware, async (req, res) => {
  try {
    const activity = await User.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(req.userId) } },
      { $unwind: "$submissions" },
      {
        $group: {
          _id: {
            date: {
              $dateToString: { format: "%Y-%m-%d", date: "$submissions.createdAt" }
            }
          },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          date: "$_id.date",
          count: 1
        }
      },
      { $sort: { date: -1 } },
      { $limit: 30 } // Last 30 active days
    ]);

    // Format output as array of { date, count }
    return res.json(activity);
  } catch (err) {
    console.error('[userRoutes] GET /activity error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * GET /api/user/submissions
 * Return latest submissions, limit 20, sorted by newest
 */
router.get('/submissions', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('submissions');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Sort descending by createdAt
    const sortedSubmissions = user.submissions.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);

    return res.json(sortedSubmissions);
  } catch (err) {
    console.error('[userRoutes] GET /submissions error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

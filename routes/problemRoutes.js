const express = require('express');
const router = express.Router();
const Problem = require('../models/Problem');


// GET all problems
router.get('/', async (req, res) => {
    try {
        const problems = await Problem.find({}, 'title difficulty'); 
        res.json(problems);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET single problem by ID
router.get('/:id', async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        res.json(problem);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

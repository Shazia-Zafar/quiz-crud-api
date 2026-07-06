const express = require("express");
const auth = require("../middleware/auth");

const Result = require("../models/Result");
const Quiz = require("../models/Quiz");
const User = require("../models/User");

const router = express.Router();


// Student History

router.get("/my", auth, async (req, res) => {

    const results = await Result.find({
        studentId: req.user.id
    })
    .populate("quizId", "title");

    res.json(results);
});


// Teacher Results

router.get("/teacher", auth, async (req, res) => {

    if (
        req.user.role !== "teacher" &&
        req.user.role !== "admin"
    ) {
        return res.status(403).json({
            msg: "Access denied"
        });
    }

    const results = await Result.find()
        .populate("studentId", "name email")
        .populate("quizId", "title");

    res.json(results);
});


// Dashboard Statistics

router.get("/stats", auth, async (req, res) => {

    try {

        const totalStudents = await User.countDocuments({
            role: "student"
        });

        const totalQuizzes = await Quiz.countDocuments();

        const totalAttempts = await Result.countDocuments();

        const results = await Result.find();

        let averageScore = 0;

        if (results.length > 0) {

            const totalPercentage = results.reduce((sum, result) => {
                return sum + (result.percentage || 0);
            }, 0);

            averageScore = Math.round(totalPercentage / results.length);
        }

        res.json({
            totalStudents,
            totalQuizzes,
            totalAttempts,
            averageScore
        });

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});

module.exports = router;
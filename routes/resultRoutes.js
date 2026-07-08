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

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Access denied"
            });
        }

        // Teachers should only see results for quizzes they created.
        // Admins can see everything.
        let resultFilter = {};

        if (req.user.role === "teacher") {
            const ownQuizzes = await Quiz.find({
                createdBy: req.user.id
            }).select("_id");

            resultFilter.quizId = {
                $in: ownQuizzes.map(q => q._id)
            };
        }

        const results = await Result.find(resultFilter)
            .populate("studentId", "name email")
            .populate("quizId", "title")
            .sort({ createdAt: -1 });

        res.json(results);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }
});


// Dashboard Statistics

router.get("/stats", auth, async (req, res) => {

    try {

        // Teachers only see stats for their own quizzes/students;
        // admins see stats across the whole platform.
        let quizFilter = {};

        if (req.user.role === "teacher") {
            quizFilter.createdBy = req.user.id;
        }

        const ownQuizzes = await Quiz.find(quizFilter).select("_id");
        const quizIds = ownQuizzes.map(q => q._id);
        const totalQuizzes = ownQuizzes.length;

        const resultFilter = req.user.role === "teacher"
            ? { quizId: { $in: quizIds } }
            : {};

        const results = await Result.find(resultFilter);

        const totalAttempts = results.length;

        let totalStudents;

        if (req.user.role === "teacher") {
            totalStudents = new Set(
                results.map(r => String(r.studentId))
            ).size;
        } else {
            totalStudents = await User.countDocuments({
                role: "student"
            });
        }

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
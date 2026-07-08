const express = require("express");
const auth = require("../middleware/auth");

const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const Attempt = require("../models/Attempt");
const Result = require("../models/Result");

const router = express.Router();


// ==============================
// All Quizzes
// ==============================

router.get("/", async (req, res) => {
    try {

        const search = req.query.search || "";

        const quizzes = await Quiz.find({
            title: {
                $regex: search,
                $options: "i"
            }
        }).populate("createdBy", "name");

        res.json(quizzes);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }
});


// ==============================
// Create Quiz
// ==============================

router.post("/", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin can create quizzes"
            });
        }

        const quiz = await Quiz.create({
            title: req.body.title,
            description: req.body.description,
            duration: req.body.duration,
            createdBy: req.user.id
        });

        res.status(201).json(quiz);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Teacher My Quizzes
// ==============================

router.get("/teacher/my", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin"
            });
        }

        const search = req.query.search || "";

        const filter = {
            createdBy: req.user.id
        };

        if (search.trim() !== "") {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } }
            ];
        }

        const quizzes = await Quiz.find(filter).sort({
            createdAt: -1
        });

        res.json(quizzes);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Get Single Quiz
// ==============================

router.get("/:id", auth, async (req, res) => {

    try {

        const quiz = await Quiz.findById(req.params.id)
            .populate("createdBy", "name email");

        if (!quiz) {
            return res.status(404).json({
                msg: "Quiz not found"
            });
        }

        const questions = await Question.find(
            {
                quizId: req.params.id
            },
            "-correctAnswer"
        );

        res.json({
            quiz,
            questions
        });

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Add Question
// ==============================

router.post("/:id/questions", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin"
            });
        }

        const quiz = await Quiz.findById(req.params.id);

        if (!quiz) {
            return res.status(404).json({
                msg: "Quiz not found"
            });
        }

        const question = await Question.create({
            quizId: req.params.id,
            questionText: req.body.questionText,
            options: req.body.options,
            correctAnswer: req.body.correctAnswer
        });

        res.status(201).json(question);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});
// ==============================
// Update Quiz
// ==============================

router.put("/:id", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin"
            });
        }

        const quiz = await Quiz.findById(req.params.id);

        if (!quiz) {
            return res.status(404).json({
                msg: "Quiz not found"
            });
        }

        if (
            quiz.createdBy.toString() !== req.user.id &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Not authorized"
            });
        }

        quiz.title = req.body.title || quiz.title;
        quiz.description = req.body.description || quiz.description;
        quiz.duration = req.body.duration || quiz.duration;

        await quiz.save();

        res.json(quiz);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Delete Quiz
// ==============================

router.delete("/:id", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin"
            });
        }

        const quiz = await Quiz.findById(req.params.id);

        if (!quiz) {
            return res.status(404).json({
                msg: "Quiz not found"
            });
        }

        if (
            quiz.createdBy.toString() !== req.user.id &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Not authorized"
            });
        }

        await Question.deleteMany({
            quizId: req.params.id
        });

        await Attempt.deleteMany({
            quizId: req.params.id
        });

        await Result.deleteMany({
            quizId: req.params.id
        });

        await quiz.deleteOne();

        res.json({
            message: "Quiz deleted successfully"
        });

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Get Quiz Questions (Teacher)
// ==============================

router.get("/:id/questions", auth, async (req, res) => {

    try {

        const questions = await Question.find({
            quizId: req.params.id
        });

        res.json(questions);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Attempt Quiz
// ==============================

router.post("/:id/attempt", auth, async (req, res) => {

    try {

        if (req.user.role !== "student") {
            return res.status(403).json({
                msg: "Only students can attempt quizzes"
            });
        }

        const alreadyAttempted = await Attempt.findOne({
            quizId: req.params.id,
            studentId: req.user.id
        });

        if (alreadyAttempted) {
            return res.status(400).json({
                msg: "You have already attempted this quiz."
            });
        }

        const questions = await Question.find({
            quizId: req.params.id
        });

        if (questions.length === 0) {
            return res.status(400).json({
                msg: "No questions found in this quiz."
            });
        }

        let score = 0;

        questions.forEach((question) => {

            const userAnswer = req.body.answers.find(
                ans => ans.questionId === question._id.toString()
            );

            if (
                userAnswer &&
                userAnswer.answer === question.correctAnswer
            ) {
                score++;
            }

        });

        const total = questions.length;
        const percentage = Math.round((score / total) * 100);

        const attempt = await Attempt.create({
            quizId: req.params.id,
            studentId: req.user.id,
            answers: req.body.answers,
            score
        });

        await Result.create({
            quizId: req.params.id,
            studentId: req.user.id,
            score,
            total,
            percentage
        });

        res.status(201).json({
            message: "Quiz submitted successfully",
            score,
            total,
            percentage,
            attempt
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            message: err.message
        });

    }

});
// ==============================
// My Results
// ==============================

router.get("/results/my", auth, async (req, res) => {

    try {

        const results = await Result.find({
            studentId: req.user.id
        })
        .populate("quizId", "title description duration")
        .sort({ createdAt: -1 });

        res.json(results);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// My Attempts
// ==============================

router.get("/my/attempts", auth, async (req, res) => {

    try {

        const attempts = await Attempt.find({
            studentId: req.user.id
        })
        .populate("quizId", "title duration")
        .sort({ createdAt: -1 });

        res.json(attempts);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Teacher - Quiz Attempts
// ==============================

router.get("/:id/attempts", auth, async (req, res) => {

    try {

        if (
            req.user.role !== "teacher" &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Only teacher/admin"
            });
        }

        const quiz = await Quiz.findById(req.params.id);

        if (!quiz) {
            return res.status(404).json({
                msg: "Quiz not found"
            });
        }

        if (
            quiz.createdBy.toString() !== req.user.id &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                msg: "Not authorized"
            });
        }

        const attempts = await Attempt.find({
            quizId: req.params.id
        })
        .populate("studentId", "name email")
        .sort({ score: -1 });

        res.json(attempts);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Leaderboard
// ==============================

router.get("/:id/leaderboard", async (req, res) => {

    try {

        const leaderboard = await Result.find({
            quizId: req.params.id
        })
        .populate("studentId", "name")
        .sort({
            score: -1,
            percentage: -1
        });

        res.json(leaderboard);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});


// ==============================
// Export Router
// ==============================

module.exports = router;
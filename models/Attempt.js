const mongoose = require("mongoose");

const attemptSchema = new mongoose.Schema({
    quizId: String,
    studentId: String,
    answers: Array,
    score: Number
});

module.exports = mongoose.model("Attempt", attemptSchema);
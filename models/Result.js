const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema({

    quizId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Quiz"
    },

    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },

    score: Number,

    total: Number,

    percentage: Number,

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports =
    mongoose.model("Result", resultSchema);
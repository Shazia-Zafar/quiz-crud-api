const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.json({ message: "API running" });
});

// Routes
const authRoutes = require("./routes/authRoutes");
const quizRoutes = require("./routes/quizRoutes");
const adminRoutes = require("./routes/adminRoutes");
const resultRoutes = require("./routes/resultRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/results", resultRoutes);
 app.get("/", (req, res) => {
       res.redirect("/auth.html");
   });

// --------------------------------------------------------
// MongoDB connection, cached across invocations.
// Serverless functions can be reused between requests, so we
// keep a promise on the global object instead of reconnecting
// (or blocking app startup on connect) every time.
// --------------------------------------------------------
let cachedConnection = global._mongooseConnection;

async function connectToDatabase() {
    if (!cachedConnection) {
        cachedConnection = mongoose
            .connect(process.env.MONGO_URI)
            .then((conn) => {
                console.log("MongoDB Connected");
                return conn;
            })
            .catch((err) => {
                cachedConnection = null;
                console.log("DB Error:", err);
                throw err;
            });
        global._mongooseConnection = cachedConnection;
    }
    return cachedConnection;
}

app.use(async (req, res, next) => {
    try {
        await connectToDatabase();
        next();
    } catch (err) {
        res.status(500).json({ message: "Database connection failed" });
    }
});

// When running locally (e.g. `node server.js`), start a real server.
// On Vercel, this file is only ever required, never executed directly,
// so app.listen is skipped and the exported app is used as the handler.
if (require.main === module) {
    connectToDatabase().then(() => {
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log("Server running on port", PORT);
        });
    });
}

module.exports = app;

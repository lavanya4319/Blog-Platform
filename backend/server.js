const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");

dotenv.config();

const app = express();

const requestLogPath = path.join(__dirname, "request-log.txt");

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    const requestLog = `\n${new Date().toISOString()} ${req.method} ${req.originalUrl} content-type=${req.headers['content-type']} auth=${!!req.headers['authorization']}`;
    fs.appendFileSync(requestLogPath, requestLog);
    next();
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI, {
    dbName: "blogPlatformDB"
})
.then(() => {
    console.log("MongoDB Connected");
    console.log("Database:", mongoose.connection.name);
})
.catch((err) => {
    console.log("MongoDB Error:", err);
});

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/posts", require("./routes/postRoutes"));

app.get("/", (req, res) => {
    res.send("Blog Platform Backend Running");
});

app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err);
    const errorLogPath = path.join(__dirname, "error-log.txt");
    try {
        fs.appendFileSync(errorLogPath, `${new Date().toISOString()} ${err.stack || err}\n`);
    } catch (writeErr) {
        console.error("Failed to write error log", writeErr);
    }
    res.status(500).json({ message: err.message || "Server error" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
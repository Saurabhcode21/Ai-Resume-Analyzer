const fs = require("fs");
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/Interview.routes");

const app = express();

// Trust reverse proxy headers in production (Render, Railway, etc.)
app.set("trust proxy", 1);

const allowedOrigins = [
    ...(process.env.CLIENT_URL || "http://localhost:5173").split(","),
    process.env.RENDER_EXTERNAL_URL || ""
]
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(express.json());
app.use(cookieParser());
app.use(
    cors((req, callback) => {
        const origin = req.header("Origin")?.replace(/\/+$/, "");
        const host = req.get("host");
        const sameOriginHttps = host ? `https://${host}` : null;
        const sameOriginHttp = host ? `http://${host}` : null;

        if (
            !origin ||
            origin === sameOriginHttps ||
            origin === sameOriginHttp ||
            allowedOrigins.includes(origin)
        ) {
            return callback(null, { origin: true, credentials: true });
        }

        return callback(new Error(`CORS blocked for origin: ${origin}`));
    })
);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString()
    });
});

app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);

const frontendDistPath = path.resolve(__dirname, "../../Frontend/dist");
if (process.env.SERVE_FRONTEND !== "false" && fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));

    app.use((req, res, next) => {
        if (req.method === "GET" && !req.path.startsWith("/api")) {
            return res.sendFile(path.join(frontendDistPath, "index.html"));
        }
        return next();
    });
}

module.exports = app;

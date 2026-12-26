const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");

const env = require("./config/env");
const { connectDB } = require("./config/db");

const {
    notFound,
    errorHandler
} = require("./middleware/errorHandler");

const healthRouter = require("./routes/health");
const authRouter = require("./routes/auth");
const resumesRouter = require("./routes/resumes");

const dashboardRouter = require("./routes/resumes");
const authRouter = require("./routes/resumes");
const insightsRouter = require("./routes/resumes");
const versionsRouter = require("./routes/resumes");
const historyRouter = require("./routes/resumes");

const app = express();

app.set("trust proxy", 1);

// CORS configuration
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || env.clientOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true
}));

// Body parsing
app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "1mb"
}));

app.use(cookieParser());

// Logging
if (!env.isProd) {
    app.use(morgan("dev"));
}

// API routes
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/resumes", resumesRouter);

app.use("/api/dashboard", dashboardRouter);
app.use("/api/insights", insightsRouter);
app.use("/api/versions",versionsRouter);
app.use("/api/history", historyRouter);




// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
async function start() {
    try {
        await connectDB();

        app.listen(env.port, () => {
            console.log(
                `Server listening on http://localhost:${env.port} (${env.nodeEnv})`
            );
        });

    } catch (err) {
        console.error("Failed to start server:", err.message);
        process.exit(1);
    }
}

// Unhandled errors
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason);
});

start();

module.exports = app;

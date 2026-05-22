require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const logger = require("./utils/logger");
const { requestLogger, errorLogger } = require("./middleware/loggerMiddleware");

const app = express();

const ensureUsersColumn = (columnName, definition) => {
  db.query(`SHOW COLUMNS FROM users LIKE '${columnName}'`, (checkErr, results) => {
    if (checkErr) {
      logger.error("Failed To Inspect Users Column", {
        columnName,
        error: checkErr.message,
      });
      return;
    }

    if (results.length > 0) {
      return;
    }

    db.query(
      `ALTER TABLE users ADD COLUMN ${columnName} ${definition}`,
      (alterErr) => {
        if (alterErr) {
          logger.error("Failed To Add Users Column", {
            columnName,
            error: alterErr.message,
          });
          return;
        }

        logger.info("Users Column Added", { columnName });
      },
    );
  });
};

app.use(cors());
app.use(express.json());

// ✅ Apply logging middleware
app.use(requestLogger);

const authRoutes = require("./routes/authRoutes");

app.use("/api/auth", authRoutes);

const eventRoutes = require("./routes/eventRoutes");
app.use("/api/events", eventRoutes);

const uploadRoutes = require("./routes/uploadRoutes");
app.use("/api/upload", uploadRoutes);

const packageRoutes = require("./routes/packageRoutes");
app.use("/api/packages", packageRoutes);

const translatorRoutes = require("./routes/translatorRoutes");
app.use("/api/translators", translatorRoutes);

const translatorVerificationRoutes = require("./routes/translatorVerificationRoutes");
app.use("/api/translators", translatorVerificationRoutes);

const blogRoutes = require("./routes/blogRoutes");
app.use("/api/blogs", blogRoutes);

const userRoutes = require("./routes/userRoutes");
app.use("/api/users", userRoutes);

const bookingRoutes = require("./routes/bookingRoutes");
app.use("/api/bookings", bookingRoutes);

const verificationRoutes = require("./routes/verificationRoutes");
app.use("/api/verify", verificationRoutes);

const travaiRoutes = require("./routes/travaiRoutes");
app.use("/api/travai", travaiRoutes);

const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);

// Serve static images
app.use("/uploads", express.static("uploads"));

app.get("/test-db", (req, res) => {
  db.query("SELECT * FROM users", (err, results) => {
    if (err) {
      logger.error("Database Error", { error: err.message });
      return res.status(500).json(err);
    }
    logger.info("Database Test Successful", { recordCount: results.length });
    res.json(results);
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    uptime: process.uptime(),
    timestamp: new Date()
  });
});

// ✅ Error logging middleware
app.use(errorLogger);

// ✅ 404 handler
app.use((req, res) => {
  logger.warn("Route Not Found", {
    method: req.method,
    path: req.path,
  });
  res.status(404).json({ message: "Route not found" });
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  logger.error("Unhandled Error", {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });
  res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
logger.info("Server Configuration", {
  port: PORT,
  environment: process.env.NODE_ENV || "development",
});

ensureUsersColumn("phone", "VARCHAR(30) NULL");
ensureUsersColumn("profileImage", "VARCHAR(255) NULL");

app.listen(PORT, "0.0.0.0", () => {
  logger.info("🚀 Server Started", {
    port: PORT,
    url: `http://0.0.0.0:${PORT}`,
    timestamp: new Date().toISOString(),
  });
});

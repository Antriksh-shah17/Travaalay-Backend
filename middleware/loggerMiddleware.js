const logger = require("../utils/logger");

// Middleware to log all incoming requests and outgoing responses
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log incoming request
  logger.info("Incoming Request", {
    method: req.method,
    path: req.path,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get("user-agent"),
    body: req.method !== "GET" ? req.body : "N/A",
  });

  // Capture original send function
  const originalSend = res.send;

  // Override send function to log response
  res.send = function (data) {
    const duration = Date.now() - startTime;

    logger.info("Outgoing Response", {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      responseSize: JSON.stringify(data).length,
    });

    // Call original send
    return originalSend.call(this, data);
  };

  next();
};

// Middleware to log errors
const errorLogger = (err, req, res, next) => {
  const duration = Date.now() - (res.locals.startTime || Date.now());

  logger.error("Request Error", {
    method: req.method,
    path: req.path,
    statusCode: res.statusCode || 500,
    error: err.message,
    stack: err.stack,
    duration: `${duration}ms`,
  });

  next(err);
};

module.exports = {
  requestLogger,
  errorLogger,
};

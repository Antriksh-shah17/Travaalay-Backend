# Winston Logger Setup Documentation

## 📋 Overview
This backend now includes **Winston Logger** with daily rotating logs organized by date. Logs are automatically separated into success, error, and combined logs.

## 📁 Log Directory Structure
```
Travaalay_Backend_Node/
├── logs/
│   ├── success/
│   │   ├── success-2026-04-10.log
│   │   ├── success-2026-04-11.log
│   │   └── ...
│   ├── error/
│   │   ├── error-2026-04-10.log
│   │   ├── error-2026-04-11.log
│   │   └── ...
│   ├── combined/
│   │   ├── combined-2026-04-10.log
│   │   ├── combined-2026-04-11.log
│   │   └── ...
│   ├── exceptions/
│   │   └── exceptions-2026-04-10.log
│   └── rejections/
│       └── rejections-2026-04-10.log
```

## 🚀 Installation

### Step 1: Install Dependencies
```bash
cd Travaalay_Backend_Node
npm install
```

This will install:
- ✅ `winston` - Core logging library
- ✅ `winston-daily-rotate-file` - Daily log rotation

### Step 2: Run the Server
```bash
npm run dev
```

Or directly:
```bash
node server.js
```

The logs directory will be automatically created on first run.

## 📝 Log Files

### 1. **Success Logs** (`logs/success/success-YYYY-MM-DD.log`)
- Contains INFO level logs
- Successful operations like logins, registrations, API calls
- Example:
```
2026-04-10 14:32:45 [INFO]: Login Successful | {"userId":1,"email":"user@example.com","name":"John Doe","role":"user"}
2026-04-10 14:32:50 [INFO]: User Registered Successfully | {"userId":2,"email":"new@example.com","name":"Jane"}
```

### 2. **Error Logs** (`logs/error/error-YYYY-MM-DD.log`)
- Contains ERROR level logs
- Database errors, validation failures, exceptions
- Example:
```
2026-04-10 14:35:22 [ERROR]: Database Error - Login | {"email":"user@example.com","error":"Connection refused"}
2026-04-10 14:36:01 [ERROR]: Login Error | {"email":"user@example.com","error":"bcrypt error"}
```

### 3. **Combined Logs** (`logs/combined/combined-YYYY-MM-DD.log`)
- Contains all log levels (INFO, WARN, ERROR, DEBUG)
- Useful for viewing complete flow
- Automatically rotates when size exceeds 20MB

### 4. **Exception Logs** (`logs/exceptions/exceptions-YYYY-MM-DD.log`)
- Uncaught exceptions
- Stack traces included

### 5. **Rejection Logs** (`logs/rejections/rejections-YYYY-MM-DD.log`)
- Unhandled promise rejections

## 🔍 Log Format
Each log entry includes:
- **Timestamp**: YYYY-MM-DD HH:mm:ss
- **Level**: INFO, WARN, ERROR, DEBUG
- **Message**: Description of the event
- **Metadata**: Additional context (JSON format)

Example:
```
2026-04-10 14:32:45 [INFO]: Login Successful | {"userId":1,"email":"user@example.com","name":"John Doe","role":"user"}
```

## 📊 Using Logs

### View Real-time Logs (Console)
When running the server, logs appear in the console with color coding:
- 🟢 INFO - Green
- 🟡 WARN - Yellow  
- 🔴 ERROR - Red

### View File Logs
```bash
# View success logs for today
tail -f logs/success/success-$(date +%Y-%m-%d).log

# View error logs for today
tail -f logs/error/error-$(date +%Y-%m-%d).log

# View all logs
tail -f logs/combined/combined-$(date +%Y-%m-%d).log

# Search for specific user login
grep "user@example.com" logs/combined/combined-*.log
```

### Search Across All Logs
```bash
# Find all failed login attempts
grep "Login Failed" logs/error/*.log

# Find all user registrations
grep "User Registered Successfully" logs/success/*.log

# Find errors from specific date
grep "Database Error" logs/error/error-2026-04-10.log
```

## 🔧 Logger API

### Import Logger
```javascript
const logger = require("../utils/logger");
```

### Log Levels

**Info (Success)**
```javascript
logger.info("User Login", {
  userId: user.id,
  email: user.email,
  timestamp: new Date().toISOString()
});
```

**Warning**
```javascript
logger.warn("Invalid OTP", {
  email: "user@example.com",
  attempt: 3
});
```

**Error**
```javascript
logger.error("Database Error", {
  error: err.message,
  query: "SELECT * FROM users"
});
```

**Debug**
```javascript
logger.debug("OTP Generated", {
  email: "user@example.com",
  otp: "123456"
});
```

## 📊 Log Rotation

- **Max Size**: 20MB per file
- **Retention**: 30 days
- **Format**: Datewise (YYYY-MM-DD)

Old logs automatically delete after 30 days.

## 🛠️ Configuration Options

Edit `utils/logger.js` to customize:

```javascript
// Change max size
maxSize: "50m"  // 50MB

// Change retention days
maxDays: "60d"  // 60 days

// Change log level (default: 'info')
// Options: 'error', 'warn', 'info', 'debug'
level: process.env.LOG_LEVEL || "info"
```

## 🔍 Key Logged Events

### Authentication
- ✅ Login attempts
- ✅ Login success
- ❌ Login failures (wrong password, user not found)
- ✅ User registration
- ✅ OTP generation and sending

### Database
- ✅ Database operations
- ❌ Query errors
- ✅ Successful inserts/updates

### Requests
- ✅ All incoming requests (method, path, IP)
- ✅ Response codes and duration
- ❌ Errors during request processing

### Server
- ✅ Server startup
- ✅ Port and environment info
- ⚠️ 404 errors
- ❌ Global error handling

## 📱 Example Log Flows

### Successful Login Flow
```
[INFO] Incoming Request: POST /api/auth/login
[INFO] Login Attempt: {"email":"user@example.com"}
[INFO] Login Successful: {"userId":1,"name":"John","role":"user"}
[INFO] Outgoing Response: 200 OK (45ms)
```

### Failed Login Flow
```
[INFO] Incoming Request: POST /api/auth/login
[INFO] Login Attempt: {"email":"user@example.com"}
[WARN] Login Failed - Invalid Password: {"email":"user@example.com","userId":1}
[ERROR] Request Error: 400 Bad Request (23ms)
```

### Registration Flow
```
[INFO] Incoming Request: POST /api/auth/verify-signup
[INFO] Signup Attempt: {"email":"new@example.com","name":"Jane"}
[INFO] User Registered Successfully: {"userId":2,"email":"new@example.com"}
[INFO] Outgoing Response: 201 Created (120ms)
```

## 🚨 Troubleshooting

### Logs Not Being Created
1. Check if `logs` directory exists: `ls -la logs/`
2. Check write permissions: `chmod 755 logs/`
3. Verify logger path is correct in `utils/logger.js`

### High Disk Usage
- Reduce retention: Change `maxDays: "15d"` in logger.js
- Increase max size: Change `maxSize: "50m"` to `maxSize: "100m"`

### Missing Logs
- Check `LOG_LEVEL` environment variable
- Ensure logger is imported in all controllers
- Verify middleware is applied in server.js

## 📈 Production Tips

1. **Log Level**: Set to 'warn' or 'error' in production
   ```bash
   LOG_LEVEL=warn node server.js
   ```

2. **Archive Old Logs**: Use cron job
   ```bash
   # Compress logs older than 30 days
   find logs/ -name "*.log" -mtime +30 -exec gzip {} \;
   ```

3. **Monitor Log Size**:
   ```bash
   du -sh logs/
   ```

4. **Centralized Logging**: Consider using ELK Stack or Datadog
   - Export logs to external service
   - Better search and analytics

## 📚 Files Modified

- ✅ `utils/logger.js` - Logger configuration
- ✅ `middleware/loggerMiddleware.js` - Request/response logging
- ✅ `controllers/authController.js` - Auth operation logging
- ✅ `server.js` - Integration with app
- ✅ `package.json` - Dependencies added

## 🎯 Next Steps

1. Integrate logger in other controllers:
   - `userRoutes.js`
   - `eventRoutes.js`
   - `uploadRoutes.js`
   - etc.

2. Example:
   ```javascript
   const logger = require("../utils/logger");
   
   exports.createEvent = (req, res) => {
     logger.info("Creating Event", { userId: req.user.id });
     // ... rest of code
   };
   ```

3. Use logs for:
   - Debugging issues
   - Monitoring user activity
   - Analytics and reporting
   - Security audits

---

**Questions?** Check the logs in real-time:
```bash
tail -f logs/combined/combined-$(date +%Y-%m-%d).log
```

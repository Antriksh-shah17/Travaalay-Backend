# 📊 Winston Logger - Quick Reference

## 🚀 Installation & Setup

### Option 1: Automatic Setup (Recommended)
```bash
cd Travaalay_Backend_Node
./setup-logs.sh
```

### Option 2: Manual Setup
```bash
cd Travaalay_Backend_Node
npm install
mkdir -p logs/{success,error,combined,exceptions,rejections}
npm run dev
```

## 📁 Log Files Structure

On first run, these directories will be created automatically:

```
Travaalay_Backend_Node/logs/
├── success/
│   └── success-2026-04-10.log (Today's success logs)
├── error/
│   └── error-2026-04-10.log (Today's error logs)
├── combined/
│   └── combined-2026-04-10.log (All logs)
├── exceptions/
│   └── exceptions-2026-04-10.log (Uncaught exceptions)
└── rejections/
    └── rejections-2026-04-10.log (Promise rejections)
```

## 🔍 Viewing Logs

### Real-time Combined Logs
```bash
tail -f logs/combined/combined-$(date +%Y-%m-%d).log
```

### Real-time Success Logs
```bash
tail -f logs/success/success-$(date +%Y-%m-%d).log
```

### Real-time Error Logs
```bash
tail -f logs/error/error-$(date +%Y-%m-%d).log
```

### Search Specific User
```bash
grep "user@example.com" logs/combined/combined-*.log
```

### Find All Login Attempts
```bash
grep "Login Attempt" logs/combined/combined-*.log
```

### Find Failed Logins
```bash
grep "Login Failed" logs/error/error-*.log
```

### Find Successful Logins
```bash
grep "Login Successful" logs/success/success-*.log
```

### Count Log Entries for Today
```bash
wc -l logs/combined/combined-$(date +%Y-%m-%d).log
```

## 📝 Log Format

Every log entry contains:
- **Timestamp**: `2026-04-10 14:32:45`
- **Level**: `[INFO]`, `[ERROR]`, `[WARN]`, `[DEBUG]`
- **Message**: Description of event
- **Metadata**: Additional context in JSON

Example:
```
2026-04-10 14:32:45 [INFO]: Login Successful | {"userId":1,"email":"user@example.com","name":"John","role":"user"}
2026-04-10 14:35:22 [ERROR]: Database Error - Login | {"email":"user@example.com","error":"Connection refused"}
```

## 🎯 Common Commands

### View last 20 lines of today's logs
```bash
tail -20 logs/combined/combined-$(date +%Y-%m-%d).log
```

### View entire log file (careful: might be large)
```bash
cat logs/combined/combined-$(date +%Y-%m-%d).log
```

### Search for errors in last 7 days
```bash
tail -f logs/error/error-*.log | tail -100
```

### Get log statistics
```bash
# Count all today's logs
echo "Total logs today:" && wc -l logs/combined/combined-$(date +%Y-%m-%d).log

# Count success logs
echo "Success logs:" && grep -c "INFO" logs/combined/combined-$(date +%Y-%m-%d).log

# Count error logs
echo "Error logs:" && grep -c "ERROR" logs/combined/combined-$(date +%Y-%m-%d).log
```

### Filter logs by time range (last hour)
```bash
grep "$(date -u -d '1 hour ago' '+%Y-%m-%d %H')" logs/combined/combined-*.log
```

### Watch errors in real-time (useful during debugging)
```bash
tail -f logs/error/error-$(date +%Y-%m-%d).log
```

### Filter by specific endpoint
```bash
grep "/api/auth/login" logs/combined/combined-*.log
```

### Find all database errors
```bash
grep "Database Error" logs/combined/combined-*.log
```

## 📊 Log Events

### Authentication Logs
✅ **Success**: User login, User registration, OTP sent
❌ **Error**: Invalid credentials, User not found, OTP invalid

### API Request Logs
ℹ️ **Info**: Every request logged with method, path, IP, status code, duration

### Database Logs
✅ **Success**: User created, Data updated
❌ **Error**: Connection failed, Query error, Constraint violation

### System Logs
ℹ️ **Info**: Server startup, Port information
⚠️ **Warning**: 404 errors, Missing fields
❌ **Error**: Unhandled exceptions, Promise rejections

## 🔧 Configuration

Edit `utils/logger.js` to customize:

```javascript
// 1. Change log level (default: 'info')
level: process.env.LOG_LEVEL || 'warn'  // Options: error, warn, info, debug

// 2. Change max file size before rotation
maxSize: "50m"  // default: 20m

// 3. Change retention period
maxDays: "60d"  // default: 30d

// 4. Change date format
datePattern: "YYYY-MM-DD"  // default: YYYY-MM-DD
```

## 🌍 Environment Variables

Create/update `.env` file:

```env
# Set log level
LOG_LEVEL=info          # Options: error, warn, info, debug

# Set environment
NODE_ENV=development    # Options: development, production

# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=travaalay

# JWT
JWT_SECRET=your_jwt_secret_key

# Email
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# API
GEMINI_API_KEY=your_gemini_key
```

Then start with:
```bash
LOG_LEVEL=warn npm run dev
```

## 📈 Production Setup

### Set to error level only
```bash
LOG_LEVEL=error npm start
```

### Archive old logs (cron job)
Add to crontab:
```bash
# Compress logs older than 7 days every day at 2 AM
0 2 * * * find /path/to/logs -name "*.log" -mtime +7 -exec gzip {} \;
```

### Monitor log size
```bash
du -sh logs/
```

### Clean old logs (30+ days)
```bash
find logs/ -name "*.log" -mtime +30 -delete
```

## 🆘 Troubleshooting

### Logs not being created?
1. Check directory permissions: `ls -la logs/`
2. Ensure logger is imported in controllers
3. Check if NODE_ENV is set correctly

### Too many logs?
- Reduce retention: `maxDays: "15d"`
- Increase file size: `maxSize: "50m"`
- Set higher log level: `LOG_LEVEL=error`

### High disk usage?
```bash
# Check size
du -sh logs/

# Delete old logs
find logs/ -name "*.log" -mtime +30 -delete

# Compress old logs
find logs/ -name "*.log" -mtime +7 -exec gzip {} \;
```

## 📚 Files Modified

✅ `utils/logger.js` - Logger setup
✅ `middleware/loggerMiddleware.js` - Request logging  
✅ `controllers/authController.js` - Auth logging
✅ `server.js` - Logger integration
✅ `package.json` - Dependencies
✅ `.gitignore` - Exclude logs from git
✅ `LOGGING_SETUP.md` - Full documentation

## 🎓 Using Logger in Your Code

### Import
```javascript
const logger = require("../utils/logger");
```

### Log Success
```javascript
logger.info("User Created", {
  userId: user.id,
  email: user.email
});
```

### Log Error
```javascript
logger.error("Database Error", {
  error: err.message,
  query: "SELECT * FROM users"
});
```

### Log Warning
```javascript
logger.warn("Invalid Input", {
  field: "email",
  value: inputEmail
});
```

### Log Debug
```javascript
logger.debug("Processing Request", {
  userId: req.user.id,
  action: "updateProfile"
});
```

## ⚡ Next Steps

1. **Test the setup:**
   ```bash
   npm run dev
   ```

2. **Make a login request** (curl or Flutter) and check logs:
   ```bash
   tail -f logs/combined/combined-$(date +%Y-%m-%d).log
   ```

3. **Integrate logger in other controllers:**
   - Copy the pattern from `authController.js`
   - Add logger to events, users, bookings, etc.

4. **Monitor daily:**
   ```bash
   # Setup a daily report (optional)
   wc -l logs/success/success-*.log logs/error/error-*.log
   ```

---

**Happy Logging! 📝**

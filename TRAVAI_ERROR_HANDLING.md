# TravAI Route - Error Handling & Logging

## ✅ Updates Made to `travaiRoutes.js`

### 1. **Logger Integration**
- Added `const logger = require("../utils/logger");`
- All requests and errors now logged with detailed context

### 2. **Request Logging**
- Logs incoming TravAI requests with city, days, budget, interests
- Records timestamp of request

### 3. **Error Handling with Specific Codes**

#### 🔴 **429 - Rate Limit Error**
**When it happens:**
- Too many requests to Gemini API in short time
- Quota exceeded for the day/month

**What happens:**
```javascript
logger.warn("Rate Limit Hit - 429", {
  city: "Mumbai",
  error: "Rate limit exceeded",
  statusCode: 429,
  retryAfter: 60  // seconds
});
```

**Response to client:**
```json
{
  "error": "Rate limit exceeded. Please try again in a few moments.",
  "statusCode": 429,
  "retryAfter": 60
}
```

**Log file location:**
- `logs/error/error-YYYY-MM-DD.log` (WARN level)
- `logs/combined/combined-YYYY-MM-DD.log`

---

#### 🔴 **503 - Service Unavailable Error**
**When it happens:**
- Gemini API is temporarily down
- Gemini servers are experiencing maintenance or overload

**What happens:**
```javascript
logger.error("Gemini Service Unavailable - 503", {
  city: "Delhi",
  error: "Service temporarily unavailable",
  statusCode: 503,
  timestamp: "2026-04-10T14:32:45.123Z"
});
```

**Response to client:**
```json
{
  "error": "AI service temporarily unavailable. Please try again later.",
  "statusCode": 503,
  "retryAfter": 300  // 5 minutes
}
```

**Log file location:**
- `logs/error/error-YYYY-MM-DD.log` (ERROR level)
- `logs/combined/combined-YYYY-MM-DD.log`

---

#### 🔴 **500 - Internal Server Error**
**When it happens:**
- Gemini API returns a server error
- Generic server-side issue

**What happens:**
```javascript
logger.error("Gemini Internal Server Error - 500", {
  city: "Mumbai",
  error: "Internal server error",
  statusCode: 500
});
```

**Response to client:**
```json
{
  "error": "AI service error. Please try again later.",
  "statusCode": 500
}
```

---

#### ⚠️ **Other Errors**
**When it happens:**
- JSON parsing errors
- Network errors
- Unknown errors

**What happens:**
```javascript
logger.error("TravAI Generation Error", {
  city: "Mumbai",
  days: 5,
  error: "Detailed error message",
  stack: "Stack trace here",
  statusCode: 500
});
```

---

## 📝 Log Examples

### SUCCESS Log
```
2026-04-10 14:32:45 [INFO]: TravAI Request | {"city":"Mumbai","days":5,"budget":"medium","interests":"general","timestamp":"2026-04-10T14:32:45.123Z"}
2026-04-10 14:32:48 [DEBUG]: AI Response Generated | {"city":"Mumbai","responseLength":1250}
2026-04-10 14:32:49 [INFO]: Itinerary Generated Successfully | {"city":"Mumbai","days":5,"placesCount":5}
```

### 429 Rate Limit Log
```
2026-04-10 14:35:22 [WARN]: Rate Limit Hit - 429 | {"city":"Mumbai","error":"Rate limit exceeded","statusCode":429,"retryAfter":"60"}
```

### 503 Service Unavailable Log
```
2026-04-10 14:40:10 [ERROR]: Gemini Service Unavailable - 503 | {"city":"Delhi","error":"Service temporarily unavailable","statusCode":503,"timestamp":"2026-04-10T14:40:10.456Z"}
```

### JSON Parse Error Log
```
2026-04-10 14:45:15 [ERROR]: JSON Parse Error | {"city":"Mumbai","error":"Unexpected token","responseText":"Invalid JSON data..."}
```

---

## 🔍 View Logs

### View ALL TravAI errors today
```bash
grep "TravAI" logs/combined/combined-$(date +%Y-%m-%d).log
```

### View 429 Rate Limit errors
```bash
grep "Rate Limit Hit - 429" logs/error/error-*.log
```

### View 503 Service errors
```bash
grep "Gemini Service Unavailable - 503" logs/error/error-*.log
```

### View specific city requests
```bash
grep "Mumbai" logs/combined/combined-*.log
```

### Real-time monitoring
```bash
tail -f logs/combined/combined-$(date +%Y-%m-%d).log | grep "TravAI"
```

### Count rate limit errors today
```bash
grep -c "429" logs/error/error-$(date +%Y-%m-%d).log
```

---

## 🎯 Error Detection Logic

### 429 Detection
```javascript
if (err.status === 429 || 
    err.message.includes("429") || 
    err.message.includes("rate"))
```

Catches:
- Status code 429
- "429" in error message
- "rate limit" in error message

### 503 Detection
```javascript
if (err.status === 503 || 
    err.message.includes("503") || 
    err.message.includes("unavailable"))
```

Catches:
- Status code 503
- "503" in error message
- "unavailable" in error message

---

## 📊 Monitoring Strategy

### Daily Monitoring
```bash
# Count by error type
echo "=== Today's TravAI Errors ==="
echo "429 Rate Limits: $(grep -c '429' logs/error/error-$(date +%Y-%m-%d).log || echo 0)"
echo "503 Service Down: $(grep -c '503' logs/error/error-$(date +%Y-%m-%d).log || echo 0)"
echo "Other Errors: $(grep -c 'TravAI Generation Error' logs/error/error-$(date +%Y-%m-%d).log || echo 0)"
```

### Alert on High Rate Limits
```bash
# If more than 10 rate limit errors, send alert
COUNT=$(grep -c "429" logs/error/error-$(date +%Y-%m-%d).log || echo 0)
if [ $COUNT -gt 10 ]; then
  echo "⚠️ Alert: High rate limiting detected!"
fi
```

---

## 🛠️ Client Implementation

### Flutter Error Handling
```dart
try {
  final response = await http.post(
    Uri.parse('$baseUrl/api/travai'),
    headers: {'Content-Type': 'application/json'},
    body: jsonEncode({...}),
  );

  if (response.statusCode == 200) {
    // Success
  } else if (response.statusCode == 429) {
    // Show: "Too many requests. Try again in a moment."
    int retryAfter = jsonDecode(response.body)['retryAfter'] ?? 60;
  } else if (response.statusCode == 503) {
    // Show: "Service temporarily down. Try again later."
    int retryAfter = jsonDecode(response.body)['retryAfter'] ?? 300;
  }
} catch (e) {
  // Handle network errors
}
```

---

## 📈 Production Recommendations

1. **Implement Retry Logic**
   - Automatically retry 429 and 503 errors
   - Use exponential backoff

2. **Rate Limiting Strategy**
   - Cache itineraries for same city/days combo
   - Limit requests per user per day

3. **Circuit Breaker Pattern**
   - If 503 errors spike, fallback to static itineraries
   - Temporarily disable TravAI endpoint

4. **Monitoring Alert**
   - Alert when 429 errors exceed threshold
   - Alert when 503 errors detected

5. **Analytics**
   - Track success rate
   - Monitor average response time
   - Identify popular city/day combinations

---

## 📚 Files Modified

✅ `routes/travaiRoutes.js` - Added logger import and comprehensive error handling

---

## ✨ Summary

| Error | Code | Log Level | Retry Time | Action |
|-------|------|-----------|------------|--------|
| Rate Limit | 429 | WARN | 60s | Retry after delay |
| Service Down | 503 | ERROR | 5min | Retry later |
| Server Error | 500 | ERROR | - | Retry or fallback |
| Parse Error | 500 | ERROR | - | Log and return error |

All errors now properly logged with context for debugging and monitoring! 🎯

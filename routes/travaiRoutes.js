const express = require("express");
const router = express.Router(); // ✅ FIX
const { GoogleGenerativeAI } = require("@google/generative-ai");
const logger = require("../utils/logger");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 🧠 Generate itinerary
router.post("/", async (req, res) => {
  const { city, days, budget = "medium", interests = "general" } = req.body;

  logger.info("TravAI Request", {
    city,
    days,
    budget,
    interests,
    timestamp: new Date().toISOString(),
  });

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite", // ✅ stable model
    });

    const prompt = `
Generate a ${days}-day travel itinerary for ${city}, India.
Traveler preferences:
- Budget: ${budget}
- Interests: ${interests}

STRICT RULES:
- Return ONLY valid JSON (no markdown, no explanation)
- Always include all fields
- Suggestions must be practical and specific to the destination and places
- Include must_carry items according to weather, terrain, culture, and activities
- Keep descriptions concise and useful
- Include image_url for each place and food item using a real public image URL

Use this exact JSON shape:
{
  "destination_summary": {
    "city": "${city}",
    "vibe": "",
    "best_for": "",
    "general_must_carry": ["", ""]
  },
  "days": [
    {
      "day": 1,
      "theme": "",
      "places": [
        {
          "name": "",
          "description": "",
          "best_time_to_visit": "",
          "must_carry": ["", ""],
          "image_url": "https://images.unsplash.com/..."
        }
      ],
      "food": [
        {
          "name": "",
          "cuisine": "",
          "description": "",
          "image_url": "https://images.unsplash.com/..."
        }
      ],
      "tips": "",
      "must_carry": ["", ""]
    }
  ]
}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    logger.debug("AI Response Generated", {
      city,
      responseLength: text.length,
    });

    const cleanJson = text.replace(/```json|```/g, "").trim();

    try {
      const parsed = JSON.parse(cleanJson);

      logger.info("Itinerary Generated Successfully", {
        city,
        days,
        placesCount: parsed.days?.length || 0,
      });

      return res.status(200).json({ itinerary: parsed });

    } catch (parseError) {
      logger.error("JSON Parse Error", {
        city,
        error: parseError.message,
        responseText: text.substring(0, 200),
      });
      return res.status(500).json({ error: "Invalid AI response" });
    }

  } catch (err) {
    // ✅ Handle 429 - Rate Limit Error
    if (err.status === 429 || err.message.includes("429") || err.message.includes("rate")) {
      logger.warn("Rate Limit Hit - 429", {
        city,
        error: err.message,
        statusCode: 429,
        retryAfter: err.headers?.["retry-after"] || "unknown",
      });

      return res.status(429).json({
        error: "Rate limit exceeded. Please try again in a few moments.",
        statusCode: 429,
        retryAfter: err.headers?.["retry-after"] || 60,
      });
    }

    // ✅ Handle 503 - Service Unavailable Error
    if (err.status === 503 || err.message.includes("503") || err.message.includes("unavailable")) {
      logger.error("Gemini Service Unavailable - 503", {
        city,
        error: err.message,
        statusCode: 503,
        timestamp: new Date().toISOString(),
      });

      return res.status(503).json({
        error: "AI service temporarily unavailable. Please try again later.",
        statusCode: 503,
        retryAfter: 300, // 5 minutes
      });
    }

    // ✅ Handle 500 - General Server Error
    if (err.status === 500 || err.message.includes("500")) {
      logger.error("Gemini Internal Server Error - 500", {
        city,
        error: err.message,
        statusCode: 500,
      });

      return res.status(500).json({
        error: "AI service error. Please try again later.",
        statusCode: 500,
      });
    }

    // ✅ Handle other errors
    logger.error("TravAI Generation Error", {
      city,
      days,
      error: err.message,
      stack: err.stack,
      statusCode: err.status || 500,
    });

    return res.status(500).json({
      error: "Failed to generate itinerary",
      statusCode: 500,
    });
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { createBooking, getTranslatorBookings, updateBookingStatus } = require("../controllers/translatorBookingController");

// GET all translators
router.get("/", (req, res) => {
  const translatorsQuery = `
    SELECT
      t.id,
      t.user_id,
      COALESCE(u.name, 'Translator') AS name,
      COALESCE(u.email, '') AS email,
      COALESCE(u.city, 'Unknown') AS city,
      COALESCE(u.verified, 0) AS verified,
      COALESCE(t.phone, '') AS phone,
      COALESCE(t.bio, 'Translator available') AS bio,
      COALESCE(t.profileImage, '') AS profileImage,
      COALESCE(t.charges, '300') AS charges
    FROM translators t
    LEFT JOIN users u ON u.id = t.user_id
  `;

  db.query(translatorsQuery, (translatorErr, translators) => {
    if (translatorErr) {
      console.error("Translator base fetch error:", translatorErr);
      return res.status(500).json(translatorErr);
    }

    if (!translators.length) {
      return res.json([]);
    }

    const userIds = translators
      .map((translator) => translator.user_id)
      .filter(Boolean);

    if (!userIds.length) {
      return res.json(
        translators.map((translator) => ({
          ...translator,
          languages: ["English", "Hindi"],
        })),
      );
    }

    db.query(
      "SELECT user_id, language FROM user_languages WHERE user_id IN (?)",
      [userIds],
      (languageErr, languageRows) => {
        if (languageErr) {
          console.error("Translator languages fetch error:", languageErr);
          return res.json(
            translators.map((translator) => ({
              ...translator,
              languages: ["English", "Hindi"],
            })),
          );
        }

        const languagesByUserId = languageRows.reduce((acc, row) => {
          if (!acc[row.user_id]) {
            acc[row.user_id] = [];
          }

          if (row.language) {
            acc[row.user_id].push(row.language);
          }

          return acc;
        }, {});

        const response = translators.map((translator) => ({
          ...translator,
          languages:
            languagesByUserId[translator.user_id]?.length
              ? [...new Set(languagesByUserId[translator.user_id])]
              : ["English", "Hindi"],
        }));

        return res.json(response);
      },
    );
  });
});

// Booking Management Routes
router.post("/bookings", createBooking);
router.get("/:userId/bookings", getTranslatorBookings);
router.put("/bookings/:id/status", updateBookingStatus);

module.exports = router;

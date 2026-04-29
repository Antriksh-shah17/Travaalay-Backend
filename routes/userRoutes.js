const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/:id/bookings", (req, res) => {
  const { id } = req.params;

  db.query(
    "SELECT id, name, email FROM users WHERE id = ?",
    [id],
    (userErr, userResults) => {
      if (userErr) return res.status(500).json(userErr);
      if (!userResults.length) {
        return res.status(404).json({ message: "User not found" });
      }

      const user = userResults[0];
      const params = [user.email, user.name, user.name];

      const query = `
        SELECT
          hb.id,
          'package' AS booking_type,
          hb.booking_date,
          hb.status,
          p.title AS title,
          p.category AS category,
          p.location AS location,
          p.price AS price,
          u.name AS counterpart_name,
          hb.traveler_name AS booked_by,
          hb.traveler_email AS booked_email,
          hb.traveler_phone AS booked_phone
        FROM host_bookings hb
        JOIN packages p ON hb.package_id = p.id
        JOIN users u ON p.host_id = u.id
        WHERE hb.traveler_email = ? OR hb.traveler_name = ?

        UNION ALL

        SELECT
          tb.id,
          'translator' AS booking_type,
          tb.booking_date,
          tb.status,
          CONCAT('Translator: ', COALESCE(ul.language, tb.language, 'Service')) AS title,
          tb.language AS category,
          COALESCE(usr.city, '') AS location,
          '' AS price,
          usr.name AS counterpart_name,
          tb.tourist_name AS booked_by,
          '' AS booked_email,
          '' AS booked_phone
        FROM translator_bookings tb
        JOIN translators t ON tb.translator_id = t.id
        JOIN users usr ON t.user_id = usr.id
        LEFT JOIN user_languages ul ON ul.user_id = usr.id AND ul.language = tb.language
        WHERE tb.tourist_name = ?

        ORDER BY booking_date DESC
      `;

      db.query(query, params, (bookingErr, results) => {
        if (bookingErr) return res.status(500).json(bookingErr);
        res.json(results);
      });
    },
  );
});

// GET profile by ID
router.get("/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT id, name, email, role, city FROM users WHERE id = ?", [id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result[0]);
    }
  );
});

module.exports = router;

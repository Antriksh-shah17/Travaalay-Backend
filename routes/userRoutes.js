const express = require("express");
const router = express.Router();
const db = require("../config/db");

const fetchUserProfile = (id, callback) => {
  db.query(
    `SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.city,
      COALESCE(NULLIF(t.phone, ''), u.phone, '') AS phone,
      u.verified,
      COALESCE(NULLIF(t.profileImage, ''), u.profileImage, '') AS profileImage
    FROM users u
    LEFT JOIN translators t ON t.user_id = u.id
    WHERE u.id = ?`,
    [id],
    (err, result) => {
      if (err) {
        callback(err);
        return;
      }
      if (!result.length) {
        callback(null, null);
        return;
      }

      const user = result[0];
      db.query(
        "SELECT language FROM user_languages WHERE user_id = ? ORDER BY language ASC",
        [id],
        (languageErr, languageRows) => {
          if (languageErr) {
            callback(languageErr);
            return;
          }

          callback(null, {
            ...user,
            languages: languageRows
              .map((row) => (row.language ?? "").toString().trim())
              .filter((language) => language.length > 0),
          });
        },
      );
    },
  );
};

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

  fetchUserProfile(id, (err, user) => {
      if (err) return res.status(500).json(err);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    });
});

router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { name, city, phone, profileImage, languages } = req.body;
  const normalizedLanguages = [
    ...new Set(
      ((Array.isArray(languages) ? languages : [])).map((language) =>
        language.toString().trim(),
      ),
    ),
  ].filter((language) => language.isNotEmpty);

  if (!name || !name.toString().trim()) {
    return res.status(400).json({ message: "Name is required" });
  }

  db.query(
    "UPDATE users SET name = ?, city = ?, phone = ?, profileImage = ? WHERE id = ?",
    [
      name.toString().trim(),
      city?.toString().trim() || null,
      phone?.toString().trim() || null,
      profileImage?.toString().trim() || null,
      id,
    ],
    (updateErr) => {
      if (updateErr) return res.status(500).json(updateErr);

      db.query(
        "UPDATE translators SET phone = ?, profileImage = ? WHERE user_id = ?",
        [
          phone?.toString().trim() || "",
          profileImage?.toString().trim() || "",
          id,
        ],
        (translatorErr) => {
          if (
            translatorErr &&
            translatorErr.code !== "ER_NO_SUCH_TABLE" &&
            translatorErr.code !== "ER_BAD_FIELD_ERROR"
          ) {
            return res.status(500).json(translatorErr);
          }

          db.query(
            "DELETE FROM user_languages WHERE user_id = ?",
            [id],
            (deleteLanguageErr) => {
              if (deleteLanguageErr) return res.status(500).json(deleteLanguageErr);

              const insertLanguages = () => {
                if (!normalizedLanguages.length) {
                  fetchUserProfile(id, (fetchErr, user) => {
                    if (fetchErr) return res.status(500).json(fetchErr);
                    if (!user) {
                      return res.status(404).json({ message: "User not found" });
                    }
                    res.json({
                      message: "Profile updated successfully",
                      user,
                    });
                  });
                  return;
                }

                const languageValues = normalizedLanguages.map((language) => [
                  id,
                  language,
                ]);
                db.query(
                  "INSERT INTO user_languages (user_id, language) VALUES ?",
                  [languageValues],
                  (insertLanguageErr) => {
                    if (insertLanguageErr) return res.status(500).json(insertLanguageErr);

                    fetchUserProfile(id, (fetchErr, user) => {
                      if (fetchErr) return res.status(500).json(fetchErr);
                      if (!user) {
                        return res.status(404).json({ message: "User not found" });
                      }
                      res.json({
                        message: "Profile updated successfully",
                        user,
                      });
                    });
                  },
                );
              }

              insertLanguages();
            },
          );
        },
      );
    },
  );
});

module.exports = router;

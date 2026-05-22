const db = require("../config/db");
const logger = require("../utils/logger");

const normalizeBookingStatus = (status) => {
  const value = (status || "").toString().trim().toLowerCase();

  // The DB stores translator booking states as Pending / Confirmed / Cancelled.
  // The app may still send Approved / Rejected, so normalize those aliases here.
  if (value === "approved" || value === "confirmed") return "Confirmed";
  if (value === "rejected" || value === "reject" || value === "cancelled") {
    return "Cancelled";
  }

  return "Pending";
};

const ensureTranslatorProfileForUser = (userId, callback) => {
  db.query(
    "SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1",
    [userId],
    (userErr, userRows) => {
      if (userErr) {
        callback(userErr);
        return;
      }

      if (!userRows.length) {
        callback(null, null);
        return;
      }

      const user = userRows[0];
      if ((user.role || "").toString().toLowerCase() !== "translator") {
        callback(null, null);
        return;
      }

      db.query(
        "SELECT id FROM translators WHERE user_id = ? LIMIT 1",
        [userId],
        (lookupErr, translatorRows) => {
          if (lookupErr) {
            callback(lookupErr);
            return;
          }

          if (translatorRows.length) {
            callback(null, translatorRows[0].id);
            return;
          }

          const fallbackBio = `${user.name || "Translator"} is available for travel language support.`;
          db.query(
            `INSERT INTO translators (user_id, phone, bio, profileImage, charges)
             VALUES (?, ?, ?, ?, ?)`,
            [userId, "", fallbackBio, "", "300"],
            (insertErr, insertResult) => {
              if (insertErr) {
                callback(insertErr);
                return;
              }

              logger.info("Translator Profile Auto-Created During Booking Fetch", {
                userId,
                email: user.email,
                translatorId: insertResult.insertId,
              });
              callback(null, insertResult.insertId);
            },
          );
        },
      );
    },
  );
};

// Tourist creates a booking for a translator
exports.createBooking = async (req, res) => {
  try {
    const { translatorId, touristName, bookingDate, language } = req.body;

    if (!translatorId || !touristName || !bookingDate || !language) {
      return res.status(400).json({ error: "All booking fields are required" });
    }

    const translatorLookupQuery = `
      SELECT id, user_id
      FROM translators
      WHERE id = ? OR user_id = ?
      LIMIT 1
    `;

    db.query(
      translatorLookupQuery,
      [translatorId, translatorId],
      (lookupErr, translatorRows) => {
        if (lookupErr) {
          logger.error("Database Error - Resolve Translator", {
            error: lookupErr.message,
            translatorId,
          });
          return res.status(500).json({ error: "Database error" });
        }

        if (!translatorRows.length) {
          return res.status(404).json({ error: "Translator not found" });
        }

        const resolvedTranslatorId = translatorRows[0].id;

        const checkQuery = `
          SELECT id
          FROM translator_bookings
          WHERE translator_id = ?
            AND tourist_name = ?
            AND LOWER(status) = 'pending'
        `;

        db.query(
          checkQuery,
          [resolvedTranslatorId, touristName],
          (checkErr, checkResults) => {
            if (checkErr) {
              logger.error("Database Error - Check Translator Booking", {
                error: checkErr.message,
              });
              return res.status(500).json({ error: "Database error" });
            }

            if (checkResults.length > 0) {
              return res.status(400).json({
                error: "You already have a pending booking request for this translator.",
              });
            }

            const query = `
              INSERT INTO translator_bookings (translator_id, tourist_name, booking_date, language, status)
              VALUES (?, ?, ?, ?, 'Pending')
            `;

            db.query(
              query,
              [resolvedTranslatorId, touristName, bookingDate, language],
              (err, results) => {
                if (err) {
                  logger.error("Database Error - Create Translator Booking", {
                    error: err.message,
                  });
                  return res.status(500).json({ error: "Database error" });
                }
                logger.info("Translator Booking Created", {
                  translatorId: resolvedTranslatorId,
                  touristName,
                });
                res.status(201).json({
                  message: "Booking requested successfully",
                  bookingId: results.insertId,
                });
              },
            );
          },
        );
      },
    );
  } catch (error) {
    logger.error("Create Translator Booking Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

// Fetch bookings for the logged-in translator (via user_id)
exports.getTranslatorBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    const resolveTranslatorQuery = `
      SELECT id
      FROM translators
      WHERE user_id = ? OR id = ?
    `;

    db.query(resolveTranslatorQuery, [userId, userId], (resolveErr, translatorRows) => {
      if (resolveErr) {
        logger.error("Database Error - Resolve Translator Bookings", {
          error: resolveErr.message,
          userId,
        });
        return res.status(500).json({ error: "Database error" });
      }

      if (!translatorRows.length) {
        ensureTranslatorProfileForUser(userId, (ensureErr, createdTranslatorId) => {
          if (ensureErr) {
            logger.error("Translator Auto-Recovery Failed", {
              userId,
              error: ensureErr.message,
            });
            return res.status(500).json({ error: "Database error" });
          }

          if (!createdTranslatorId) {
            return res.status(200).json([]);
          }

          return res.status(200).json([]);
        });
        return;
      }

      const translatorIds = translatorRows.map((row) => row.id);
      const query = `
        SELECT tb.*
        FROM translator_bookings tb
        WHERE tb.translator_id IN (?)
        ORDER BY tb.booking_date DESC
      `;

      db.query(query, [translatorIds], (err, results) => {
        if (err) {
          logger.error("Database Error - Fetch Translator Bookings", {
            error: err.message,
            userId,
            translatorIds,
          });
          return res.status(500).json({ error: "Database error" });
        }
        res.status(200).json(results);
      });
    });
  } catch (error) {
    logger.error("Fetch Translator Bookings Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

// Approve or reject a booking
exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const status = normalizeBookingStatus(req.body?.status);

    const query = `UPDATE translator_bookings SET status = ? WHERE id = ?`;
    
    db.query(query, [status, id], (err, results) => {
      if (err) {
        logger.error("Database Error - Update Translator Booking", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      if (!results.affectedRows) {
        return res.status(404).json({ error: "Booking not found" });
      }
      logger.info(`Translator Booking ${status}`, { bookingId: id });
      res.status(200).json({ message: `Booking status updated to ${status}` });
    });
  } catch (error) {
    logger.error("Update Translator Booking Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

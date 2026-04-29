const express = require("express");
const router = express.Router();
const db = require("../config/db");

const normalizeBookingStatus = (status) => {
  const value = (status || "").toString().trim().toLowerCase();

  if (value === "approved" || value === "confirmed") return "Approved";
  if (value === "rejected" || value === "reject" || value === "cancelled") {
    return "Rejected";
  }

  return "Pending";
};

// Create booking
router.post("/", (req, res) => {
  const {
    package_id,
    user_id,
    traveler_name,
    traveler_email,
    traveler_phone,
    date,
  } = req.body;

  if (!package_id || !date) {
    return res.status(400).json({ error: "Package and booking date are required" });
  }

  const createBooking = (resolvedName, resolvedEmail, resolvedPhone) => {
    if (!resolvedName || !resolvedEmail) {
      return res.status(400).json({
        error: "Logged-in user details are required to create a booking",
      });
    }

    db.query(
      `SELECT id
       FROM host_bookings
       WHERE package_id = ?
         AND traveler_email = ?
         AND booking_date = ?
         AND LOWER(status) = 'pending'`,
      [package_id, resolvedEmail, date],
      (checkErr, existingRows) => {
        if (checkErr) return res.status(500).json(checkErr);
        if (existingRows.length) {
          return res.status(400).json({
            error: "You already have a pending booking request for this package on this date",
          });
        }

        db.query(
          "INSERT INTO host_bookings (package_id, traveler_name, traveler_email, traveler_phone, booking_date, status) VALUES (?, ?, ?, ?, ?, ?)",
          [
            package_id,
            resolvedName,
            resolvedEmail,
            resolvedPhone || "",
            date,
            "Pending",
          ],
          (err, result) => {
            if (err) return res.status(500).json(err);
            res.status(201).json({
              message: "Booking request sent to host successfully",
              bookingId: result.insertId,
              status: "Pending",
            });
          }
        );
      },
    );
  };

  if (user_id) {
    db.query(
      "SELECT name, email FROM users WHERE id = ?",
      [user_id],
      (userErr, userRows) => {
        if (userErr) return res.status(500).json(userErr);
        if (!userRows.length) {
          return res.status(404).json({ error: "User not found" });
        }

        const user = userRows[0];
        createBooking(
          user.name,
          user.email,
          traveler_phone,
        );
      },
    );
    return;
  }

  createBooking(traveler_name, traveler_email, traveler_phone);
});

router.get("/host/:userId", (req, res) => {
  const { userId } = req.params;

  const query = `
    SELECT
      hb.*,
      p.title AS package_name,
      p.category AS package_category,
      p.description AS package_description,
      p.price AS package_price,
      p.location AS package_location,
      p.telescopeProvided,
      p.bestViewingTime,
      p.weatherDep,
      p.stargazingStatus,
      p.event_date,
      p.event_time
    FROM host_bookings hb
    JOIN packages p ON hb.package_id = p.id
    WHERE p.host_id = ?
    ORDER BY hb.booking_date DESC
  `;

  db.query(query, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    res.status(200).json(results);
  });
});

router.put("/host/:bookingId/status", (req, res) => {
  const { bookingId } = req.params;
  const { userId } = req.body;
  const status = normalizeBookingStatus(req.body?.status);

  if (!userId) {
    return res.status(400).json({ error: "Host userId is required" });
  }

  const verifyQuery = `
    SELECT hb.id
    FROM host_bookings hb
    JOIN packages p ON hb.package_id = p.id
    WHERE hb.id = ? AND p.host_id = ?
  `;

  db.query(verifyQuery, [bookingId, userId], (verifyErr, verifyRows) => {
    if (verifyErr) return res.status(500).json({ error: "Database error" });
    if (!verifyRows.length) {
      return res.status(404).json({ error: "Booking not found for this host" });
    }

    db.query(
      "UPDATE host_bookings SET status = ? WHERE id = ?",
      [status, bookingId],
      (updateErr, result) => {
        if (updateErr) return res.status(500).json({ error: "Database error" });
        if (!result.affectedRows) {
          return res.status(404).json({ error: "Booking not found" });
        }

        res.status(200).json({
          message: `Booking status updated to ${status}`,
        });
      },
    );
  });
});

module.exports = router;

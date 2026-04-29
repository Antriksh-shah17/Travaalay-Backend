const db = require("../config/db");
const logger = require("../utils/logger");

const normalizeBookingStatus = (status) => {
  const value = (status || "").toString().trim().toLowerCase();

  if (value === "approved" || value === "confirmed") return "Approved";
  if (value === "rejected" || value === "reject" || value === "cancelled") {
    return "Rejected";
  }

  return "Pending";
};

exports.getAllUsers = async (req, res) => {
  try {
    const query = `SELECT id, name, email, role, city, verified FROM users ORDER BY id DESC`;
    db.query(query, (err, results) => {
      if (err) {
        logger.error("Database Error - Fetch All Users", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      res.status(200).json(results);
    });
  } catch (error) {
    logger.error("Fetch All Users Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.getTranslatorBookings = async (req, res) => {
  try {
    const query = `
      SELECT tb.*, u.name as translator_name, u.email as translator_email
      FROM translator_bookings tb
      JOIN translators t ON tb.translator_id = t.id
      JOIN users u ON t.user_id = u.id
      ORDER BY tb.booking_date DESC
    `;
    db.query(query, (err, results) => {
      if (err) {
        logger.error("Database Error - Fetch All Translator Bookings", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      res.status(200).json(results);
    });
  } catch (error) {
    logger.error("Fetch All Translator Bookings Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.getHostBookings = async (req, res) => {
  try {
    const query = `
      SELECT
        hb.*,
        p.title as package_name,
        p.category as package_category,
        p.description as package_description,
        p.price as package_price,
        p.location as package_location,
        p.telescopeProvided,
        p.bestViewingTime,
        p.weatherDep,
        p.stargazingStatus,
        p.event_date,
        p.event_time,
        u.name as host_name
      FROM host_bookings hb
      JOIN packages p ON hb.package_id = p.id
      JOIN users u ON p.host_id = u.id
      ORDER BY hb.booking_date DESC
    `;
    db.query(query, (err, results) => {
      if (err) {
        logger.error("Database Error - Fetch All Host Bookings", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      res.status(200).json(results);
    });
  } catch (error) {
    logger.error("Fetch All Host Bookings Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

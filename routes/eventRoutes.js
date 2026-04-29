const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET ALL EVENTS
router.get("/", (req, res) => {
  db.query("SELECT * FROM events ORDER BY event_date ASC", (err, results) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json(results);
  });
});

module.exports = router;
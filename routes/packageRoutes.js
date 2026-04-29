const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET all packages
router.get("/", (req, res) => {
  db.query("SELECT * FROM packages", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

router.post("/", (req, res) => {
  const {
    host_id,
    category,
    title,
    description,
    price,
    location,
    telescopeProvided,
    bestViewingTime,
    weatherDep,
    stargazingStatus,
    event_date,
    event_time,
    imageUrl,
  } = req.body;

  if (!host_id || !category || !title || !description || !price || !location) {
    return res.status(400).json({ message: "Missing required package fields" });
  }

  const query = `
    INSERT INTO packages (
      host_id,
      category,
      title,
      description,
      price,
      location,
      telescopeProvided,
      bestViewingTime,
      weatherDep,
      stargazingStatus,
      event_date,
      event_time,
      imageUrl,
      createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;

  db.query(
    query,
    [
      host_id,
      category,
      title,
      description,
      price,
      location,
      telescopeProvided ? 1 : 0,
      bestViewingTime || "",
      weatherDep || "",
      stargazingStatus || "",
      event_date || null,
      event_time || "",
      imageUrl || "",
    ],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.status(201).json({
        message: "Package created successfully",
        id: result.insertId,
      });
    },
  );
});

module.exports = router;

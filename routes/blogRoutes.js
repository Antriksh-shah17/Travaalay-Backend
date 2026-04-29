const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET all blogs
router.get("/", (req, res) => {
  db.query("SELECT * FROM blogs ORDER BY blog_date DESC, id DESC", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

router.post("/", (req, res) => {
  const { title, description, image, date } = req.body;

  if (!title || !description) {
    return res.status(400).json({ message: "Title and description are required" });
  }

  const blogDate = date || new Date().toISOString().split("T")[0];

  db.query(
    "INSERT INTO blogs (title, description, blog_date, image) VALUES (?, ?, ?, ?)",
    [title, description, blogDate, image || ""],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.status(201).json({
        message: "Blog created successfully",
        id: result.insertId,
      });
    },
  );
});

module.exports = router;

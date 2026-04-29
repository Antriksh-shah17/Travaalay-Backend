const express = require("express");
const router = express.Router();
const multer = require("multer");
const db = require("../config/db");

// 📦 Multer storage config
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });


// ========================
// 📤 UPLOAD DOCUMENT
// ========================
router.post("/", upload.single("document"), (req, res) => {
  const { user_id, document_type, document_number } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: "File required" });
  }

  const filePath = req.file.filename;

  db.query(
    "INSERT INTO user_verifications (user_id, document_type, document_number, document_image) VALUES (?, ?, ?, ?)",
    [user_id, document_type, document_number, filePath],
    (err) => {
      if (err) return res.status(500).json(err);

      res.json({ message: "Document uploaded, pending verification" });
    }
  );
});


// ========================
// 👀 GET ALL REQUESTS (ADMIN)
// ========================
router.get("/", (req, res) => {
  db.query("SELECT * FROM user_verifications", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});


// ========================
// ✅ UPDATE STATUS (ADMIN)
// ========================
router.put("/:id", (req, res) => {
  const { status } = req.body; // Approved / Rejected

  db.query(
    "UPDATE user_verifications SET status=? WHERE id=?",
    [status, req.params.id],
    (err) => {
      if (err) return res.status(500).json(err);

      res.json({ message: "Verification updated" });
    }
  );
});

module.exports = router;
const db = require("../config/db");
const logger = require("../utils/logger");

exports.uploadDocument = async (req, res) => {
  try {
    const { translatorId, documentType } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const fileUrl = `/uploads/documents/${req.file.filename}`;

    const query = `
      INSERT INTO translator_documents (translator_id, document_type, file_url, status)
      VALUES (?, ?, ?, 'pending')
    `;

    db.query(query, [translatorId, documentType, fileUrl], (err, results) => {
      if (err) {
        logger.error("Database Error - Upload Document", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      logger.info("Document Uploaded", { translatorId, documentType });
      res.status(201).json({ message: "Document uploaded successfully", fileUrl });
    });
  } catch (error) {
    logger.error("Upload Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.requestVerification = async (req, res) => {
  try {
    const { translatorId, name, email, city } = req.body;

    const query = `
      INSERT INTO verification_requests (translator_id, name, email, city, status)
      VALUES (?, ?, ?, ?, 'pending')
      ON DUPLICATE KEY UPDATE status = 'pending', requested_at = CURRENT_TIMESTAMP
    `;

    db.query(query, [translatorId, name, email, city], (err, results) => {
      if (err) {
        logger.error("Database Error - Verification Request", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      logger.info("Verification Requested", { translatorId });
      res.status(201).json({ message: "Verification request sent" });
    });
  } catch (error) {
    logger.error("Verification Request Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.getVerificationRequests = async (req, res) => {
  try {
    const query = `
      SELECT vr.*, u.role 
      FROM verification_requests vr
      LEFT JOIN users u ON vr.translator_id = u.id
      ORDER BY vr.requested_at DESC
    `;
    
    db.query(query, (err, results) => {
      if (err) {
        logger.error("Database Error - Fetch Requests", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      res.status(200).json(results);
    });
  } catch (error) {
    logger.error("Fetch Requests Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.getTranslatorDocuments = async (req, res) => {
  try {
    const { translatorId } = req.params;
    const query = `SELECT * FROM translator_documents WHERE translator_id = ?`;
    
    db.query(query, [translatorId], (err, results) => {
      if (err) {
        logger.error("Database Error - Fetch Documents", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      res.status(200).json(results);
    });
  } catch (error) {
    logger.error("Fetch Documents Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};

exports.updateVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // e.g., 'approved' or 'rejected'

    const query = `UPDATE verification_requests SET status = ? WHERE id = ?`;
    
    db.query(query, [status, id], (err, results) => {
      if (err) {
        logger.error("Database Error - Update Status", { error: err.message });
        return res.status(500).json({ error: "Database error" });
      }
      
      // Automatically update the 'verified' flag in the 'users' table
      if (status === 'approved' || status === 'rejected') {
        const isVerified = status === 'approved' ? 1 : 0;
        const updateUserQuery = `
          UPDATE users u
          JOIN verification_requests vr ON u.id = vr.translator_id
          SET u.verified = ?
          WHERE vr.id = ?
        `;
        db.query(updateUserQuery, [isVerified, id], (updateErr) => {
          if (updateErr) logger.error("Database Error - Verify User Profile", { error: updateErr.message });
        });
      }

      logger.info("Verification Updated", { requestId: id, status });
      res.status(200).json({ message: `Verification status updated to ${status}` });
    });
  } catch (error) {
    logger.error("Update Status Error", { error: error.message });
    res.status(500).json({ error: "Internal server error" });
  }
};
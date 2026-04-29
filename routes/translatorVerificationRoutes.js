const express = require("express");
const router = express.Router();
const { 
  uploadDocument, 
  requestVerification,
  getVerificationRequests,
  getTranslatorDocuments,
  updateVerificationStatus
} = require("../controllers/translatorVerificationController");
const upload = require("../middleware/documentUploadMiddleware");

// Translator-facing routes
router.post("/upload-document", upload.single("document"), uploadDocument);
router.post("/request-verification", requestVerification);

// Admin-facing routes
router.get("/requests", getVerificationRequests);
router.get("/documents/:translatorId", getTranslatorDocuments);
router.put("/requests/:id", updateVerificationStatus);

module.exports = router;